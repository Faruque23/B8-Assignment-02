import jwt, { SignOptions } from "jsonwebtoken";
import config from "../config/env";
import { JwtUserPayload, UserRole } from "../modules/auth/auth.interface";

const ROLES: readonly UserRole[] = ["attendee", "organizer"];

export const createToken = (payload: JwtUserPayload): string =>
  jwt.sign({ id: payload.id, role: payload.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as SignOptions["expiresIn"],
  });

// Throws if the token is invalid, expired, or does not carry a valid { id, role }
export const verifyToken = (token: string): JwtUserPayload => {
  const decoded = jwt.verify(token, config.jwtSecret);

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.id !== "number" ||
    !ROLES.includes(decoded.role as UserRole)
  ) {
    throw new Error("Invalid token payload");
  }

  return { id: decoded.id, role: decoded.role as UserRole };
};
