import bcrypt from "bcrypt";
import pool from "../../config/db";
import AppError from "../../utils/AppError";
import { createToken } from "../../utils/jwt";
import { LoginResult, PublicUser, UserRole } from "./auth.interface";
import { LoginInput, SignupInput } from "./auth.validation";

const SALT_ROUNDS = 10;

// Compared against when the email is unknown, so both failure paths take similar time
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", SALT_ROUNDS);
const INVALID_CREDENTIALS = "Invalid email or password";

const signup = async (payload: SignupInput): Promise<PublicUser> => {
  const { name, email, password, role } = payload;

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
  if ((existing.rowCount ?? 0) > 0) {
    throw new AppError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0] as PublicUser;
};

interface UserWithPassword {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  password: string;
}

const login = async (payload: LoginInput): Promise<LoginResult> => {
  const { email, password } = payload;

  const result = await pool.query<UserWithPassword>(
    "SELECT id, name, email, role, password FROM users WHERE email = $1",
    [email],
  );
  const user = result.rows[0];

  const passwordMatches = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !passwordMatches) {
    throw new AppError(401, INVALID_CREDENTIALS);
  }

  const token = createToken({ id: user.id, role: user.role });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const AuthService = {
  signup,
  login,
};
