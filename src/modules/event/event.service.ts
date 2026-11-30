import pool from "../../config/db";
import AppError from "../../utils/AppError";
import { Event, EventWithOrganizer } from "./event.interface";
import { CreateEventInput } from "./event.validation";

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

export const EventService = {
  createEvent,
  getAllEvents,
  getEventById,
};
