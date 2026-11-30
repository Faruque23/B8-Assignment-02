import { z } from "zod";

const MAX_INT = 2147483647;
const MAX_PRICE = 99999999.99; // NUMERIC(10, 2) upper limit

const requiredText = (field: string, max?: number) => {
  let schema = z.string({ error: `${field} is required` }).trim().min(1, `${field} is required`);
  if (max) schema = schema.max(max, `${field} must be at most ${max} characters`);
  return schema;
};

// Accepts a JSON number or a numeric string such as "1500.00"
const numeric = (field: string) =>
  z.union([z.number(), z.string().trim().regex(/^-?\d+(\.\d+)?$/).transform(Number)], {
    error: `${field} must be a number`,
  });

// ISO 8601 date or date-time, e.g. "2026-12-10" or "2026-12-10T10:00:00.000Z"
const eventDate = z
  .string({ error: "Date is required" })
  .trim()
  .refine(
    (value) => /^\d{4}-\d{2}-\d{2}/.test(value) && !Number.isNaN(Date.parse(value)),
    "Date must be a valid ISO 8601 date-time, e.g. 2026-12-10T10:00:00.000Z",
  )
  .transform((value) => new Date(value));

const totalSeats = numeric("Total seats").pipe(
  z
    .number()
    .int("Total seats must be a whole number")
    .gt(0, "Total seats must be greater than 0")
    .max(MAX_INT, "Total seats is too large"),
);

const price = numeric("Price").pipe(
  z.number().min(0, "Price must be 0 or greater").max(MAX_PRICE, "Price is too large"),
);

export const createEventSchema = z.object({
  title: requiredText("Title", 255),
  description: requiredText("Description"),
  category: requiredText("Category", 50),
  date: eventDate,
  location: requiredText("Location", 255),
  total_seats: totalSeats,
  price,
});

// Every field optional, but at least one updatable field must be present
export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided to update",
  });

export const getEventsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type GetEventsQuery = z.infer<typeof getEventsQuerySchema>;
