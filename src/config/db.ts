import { Pool } from "pg";
import config from "./env";

const isLocalDatabase = /localhost|127\.0\.0\.1/.test(config.databaseUrl);

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: isLocalDatabase ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err.message);
});

export const testDatabaseConnection = async (): Promise<void> => {
  const result = await pool.query<{ now: Date }>("SELECT NOW() AS now");
  console.log(`Database connected at ${result.rows[0]?.now.toISOString()}`);
};

export default pool;
