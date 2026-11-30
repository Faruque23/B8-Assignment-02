import pool from "../../config/db";
import AppError from "../../utils/AppError";
import withTransaction from "../../utils/withTransaction";
import { JwtUserPayload } from "../auth/auth.interface";
import { Booking, BookingStatus, UserBooking } from "./booking.interface";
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

interface UserBookingRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

const getMyBookings = async (userId: number): Promise<UserBooking[]> => {
  const result = await pool.query<UserBookingRow>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (bookingId: number, user: JwtUserPayload): Promise<Booking> =>
  withTransaction(async (client) => {
    // 1. Booking must exist (404) and belong to the caller (403)
    const bookingResult = await client.query<Booking>(
      `SELECT ${BOOKING_COLUMNS} FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId],
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== user.id) {
      throw new AppError(403, "Forbidden: you can only cancel your own bookings");
    }

    // 2. Cannot cancel twice
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    // 3. Cannot cancel once the event has started
    const eventResult = await client.query<{ date: Date }>(
      "SELECT date FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    // 4. Mark cancelled and give the seats back
    const updated = await client.query<Booking>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId],
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    return updated.rows[0] as Booking;
  });

export const BookingService = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
