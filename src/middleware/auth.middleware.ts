/// <reference path="../types/express.d.ts" />
import { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError";
import { verifyToken } from "../utils/jwt";
import { UserRole } from "../modules/auth/auth.interface";

// Accepts both "Bearer <token>" and a bare "<token>"
const extractToken = (header: string | undefined): string | null => {
  if (!header) return null;

  const value = header.trim();
  const token = /^bearer\s+/i.test(value) ? value.replace(/^bearer\s+/i, "").trim() : value;

  if (!token || /\s/.test(token) || /^bearer$/i.test(token)) return null;
  return token;
};

// auth() allows any logged-in user; auth("organizer") also restricts by role
const auth =
  (...allowedRoles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const token = extractToken(req.headers.authorization);
    if (!token) {
      throw new AppError(401, "Unauthorized: authentication token is missing");
    }

    try {
      req.user = verifyToken(token);
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "Forbidden: you do not have permission to perform this action");
    }

    next();
  };

export default auth;
