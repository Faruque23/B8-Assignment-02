import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import AppError, { ErrorDetail } from "../utils/AppError";

interface RequestSchemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

type RequestPart = keyof RequestSchemas;

const formatIssues = (issues: z.core.$ZodIssue[], part: RequestPart): ErrorDetail[] =>
  issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join(".") : part,
    message: issue.message,
  }));

// Validates req.body / req.params / req.query against Zod schemas.
// Valid data replaces the raw input, so controllers receive clean, typed values.
const validateRequest =
  (schemas: RequestSchemas) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const errors: ErrorDetail[] = [];
    const parts: RequestPart[] = ["params", "query", "body"];

    for (const part of parts) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        errors.push(...formatIssues(result.error.issues, part));
        continue;
      }

      if (part === "body") {
        req.body = result.data;
      } else {
        // req.query is a getter in Express 5, so redefine it instead of assigning
        Object.defineProperty(req, part, {
          value: result.data,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
    }

    if (errors.length > 0) {
      throw new AppError(400, "Validation Error", errors);
    }

    next();
  };

export default validateRequest;
