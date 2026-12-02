/// <reference path="../types/express.d.ts" />
import { Request } from "express";
import AppError from "./AppError";
import { JwtUserPayload } from "../modules/auth/auth.interface";

// Returns req.user on routes protected by the auth middleware
const getAuthUser = (req: Request): JwtUserPayload => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized: authentication token is missing");
  }
  return req.user;
};

export default getAuthUser;
