import { PoolClient } from "pg";
import pool from "../../config/db";
import AppError from "../../utils/AppError";
import withTransaction from "../../utils/withTransaction";
import { JwtUserPayload } from "../auth/auth.interface";
import { Event, EventWithOrganizer } from "./event.interface";
import { CreateEventInput, UpdateEventInput } from "./event.validation";

// Columns a client may change; the SET clause is built only from these names
const UPDATABLE_COLUMNS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

export const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

// Escapes LIKE wildcards so a search for "100%" matches the text literally
const escapeLikePattern = (value: string): string => value.replace(/[\\%_]/g, "\\$&");

const createEvent = async (payload: CreateEventInput, organizerId: number): Promise<Event> => {
  const { title, description, category, date, location, total_seats, price } = payload;

  const result = await pool.query<Event>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0] as Event;
};

const getAllEvents = async (search?: string): Promise<Event[]> => {
  if (search) {
    const pattern = `%${escapeLikePattern(search)}%`;
    const result = await pool.query<Event>(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query<Event>(
    `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
};

interface EventOrganizerRow extends Event {
  organizer_name: string;
  organizer_email: string;
}

const getEventById = async (id: number): Promise<EventWithOrganizer> => {
  const result = await pool.query<EventOrganizerRow>(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

// Locks the event row for the rest of the transaction, then applies 404 -> 403 checks
const findOwnedEventForUpdate = async (
  client: PoolClient,
  eventId: number,
  user: JwtUserPayload,
): Promise<Event> => {
  const result = await client.query<Event>(
    `SELECT ${EVENT_COLUMNS} FROM events WHERE id = $1 FOR UPDATE`,
    [eventId],
  );

  const event = result.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (user.role !== "organizer" || event.organizer_id !== user.id) {
    throw new AppError(403, "Forbidden: you can only modify events you organize");
  }

  return event;
};

const countSoldTickets = async (client: PoolClient, eventId: number): Promise<number> => {
  const result = await client.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  return result.rows[0]?.sold ?? 0;
};

const updateEvent = async (
  eventId: number,
  payload: UpdateEventInput,
  user: JwtUserPayload,
): Promise<Event> =>
  withTransaction(async (client) => {
    await findOwnedEventForUpdate(client, eventId, user);

    const setClauses: string[] = [];
    const values: unknown[] = [];

    for (const column of UPDATABLE_COLUMNS) {
      const value = payload[column];
      if (value !== undefined) {
        values.push(value);
        setClauses.push(`${column} = $${values.length}`);
      }
    }

    // Seat adjustment: available = new total - confirmed tickets already sold
    if (payload.total_seats !== undefined) {
      const sold = await countSoldTickets(client, eventId);
      const newAvailable = payload.total_seats - sold;

      if (newAvailable < 0) {
        throw new AppError(
          400,
          `Total seats cannot be lower than the ${sold} ticket(s) already sold for this event`,
        );
      }

      values.push(newAvailable);
      setClauses.push(`available_seats = $${values.length}`);
    }

    values.push(eventId);
    const result = await client.query<Event>(
      `UPDATE events
       SET ${setClauses.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values,
    );

    return result.rows[0] as Event;
  });

const deleteEvent = async (eventId: number, user: JwtUserPayload): Promise<void> =>
  withTransaction(async (client) => {
    await findOwnedEventForUpdate(client, eventId, user);

    const confirmed = await client.query(
      `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
      [eventId],
    );
    if ((confirmed.rowCount ?? 0) > 0) {
      throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }

    // Remaining cancelled bookings are removed by ON DELETE CASCADE
    await client.query("DELETE FROM events WHERE id = $1", [eventId]);
  });

export const EventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
