export type UserRole = "attendee" | "organizer";

// User as returned to clients: the password hash is never included
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}
