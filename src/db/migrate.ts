import pool from "../config/db";
import { schemaSql } from "./schema";

const migrate = async (): Promise<void> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(schemaSql);
    await client.query("COMMIT");
    console.log("Database schema is up to date");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Migration failed:", (error as Error).message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

migrate();
