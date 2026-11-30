import { z } from "zod";

const MAX_INT_ID = 2147483647; // PostgreSQL INTEGER / SERIAL upper limit

// Path parameter `:id` must be a positive whole number, e.g. "1", "42"
export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "Id must be a positive integer")
    .transform(Number)
    .refine((id) => id <= MAX_INT_ID, "Id must be a positive integer"),
});

export type IdParam = z.infer<typeof idParamSchema>;
