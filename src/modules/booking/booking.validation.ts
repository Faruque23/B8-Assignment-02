import { z } from "zod";

const MAX_INT = 2147483647;

// Accepts a JSON number or a numeric string such as "2"
const wholeNumber = (field: string, minMessage: string) =>
  z
    .union([z.number(), z.string().trim().regex(/^-?\d+(\.\d+)?$/).transform(Number)], {
      error: `${field} must be a number`,
    })
    .pipe(
      z
        .number()
        .int(`${field} must be a whole number`)
        .min(1, minMessage)
        .max(MAX_INT, `${field} is too large`),
    );

export const createBookingSchema = z.object({
  event_id: wholeNumber("Event id", "Event id must be a positive integer"),
  tickets_booked: wholeNumber("Tickets booked", "Must be at least 1"),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
