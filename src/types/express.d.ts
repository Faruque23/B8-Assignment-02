import { JwtUserPayload } from "../modules/auth/auth.interface";

declare global {
  namespace Express {
    interface Request {
      // Set by the auth middleware after the JWT is verified
      user?: JwtUserPayload;
    }
  }
}

export {};
