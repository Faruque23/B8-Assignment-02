import AppError from "../../utils/AppError";
import withTransaction from "../../utils/withTransaction";
import { JwtUserPayload } from "../auth/auth.interface";
import { Booking } from "./booking.interface";
import { CreateBookingInput } from "./booking.validation";

export const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price,
  status, created_at, updated_at`;

interface EventForBooking {
  id: number;
  date: Date;
  available_seats: number;
  price: string;
  organizer_id: number;
}

const createBooking = async (payload: CreateBookingInput, user: JwtUserPayload): Promise<Booking> =>
  withTransaction(async (client) => {
    const { event_id, tickets_booked } = payload;

    // 1. Find the event and lock its row so concurrent bookings queue up
    const eventResult = await client.query<EventForBooking>(
      `SELECT id, date, available_seats, price, organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [event_id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2. Organizers cannot book their own events
    if (event.organizer_id === user.id) {
      throw new AppError(403, "Forbidden: organizers cannot book tickets for their own events");
    }

    // 3. The event must not have started yet
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }

    // 4. Enough seats must be available
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // 5 + 6. Decrement seats, then insert the booking with total_price = price * tickets
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id],
    );

    const bookingResult = await client.query<Booking>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3::int, $4::numeric * $3::int, 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [event_id, user.id, tickets_booked, event.price],
    );

    return bookingResult.rows[0] as Booking;
  });

export const BookingService = {
  createBooking,
};
