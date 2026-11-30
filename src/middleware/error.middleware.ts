import { NextFunction, Request, Response } from "express";
import AppError, { ErrorDetail } from "../utils/AppError";

interface ErrorBody {
  success: false;
  message: string;
  errors?: ErrorDetail[];
}

interface PgError {
  code: string;
  constraint?: string;
}

const isPgError = (err: unknown): err is PgError =>
  typeof err === "object" &&
  err !== null &&
  "code" in err &&
  typeof (err as { code: unknown }).code === "string" &&
  /^[0-9A-Z]{5}$/.test((err as { code: string }).code);

const isJsonSyntaxError = (err: unknown): boolean =>
  err instanceof SyntaxError &&
  (err as SyntaxError & { type?: string }).type === "entity.parse.failed";

// Translates database errors into safe client-facing errors (no raw SQL details)
const fromPgError = (err: PgError): { statusCode: number; message: string } => {
  switch (err.code) {
    case "23505": // unique_violation
      return { statusCode: 409, message: "Resource already exists" };
    case "23503": // foreign_key_violation
      return { statusCode: 400, message: "Referenced resource does not exist" };
    case "23514": // check_violation
    case "23502": // not_null_violation
    case "22P02": // invalid_text_representation
    case "22007": // invalid_datetime_format
    case "22008": // datetime_field_overflow
    case "22003": // numeric_value_out_of_range
    case "22001": // string_data_right_truncation
      return { statusCode: 400, message: "Invalid input data" };
    default:
      return { statusCode: 500, message: "Internal Server Error" };
  }
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// Express recognizes error handlers by their 4 parameters, so `_next` must stay
export const globalErrorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: ErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (isJsonSyntaxError(err)) {
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (isPgError(err)) {
    ({ statusCode, message } = fromPgError(err));
  }

  if (statusCode >= 500) {
    console.error("Unhandled error:", err);
  }

  const body: ErrorBody = { success: false, message };
  if (errors && errors.length > 0) {
    body.errors = errors;
  }

  res.status(statusCode).json(body);
};
