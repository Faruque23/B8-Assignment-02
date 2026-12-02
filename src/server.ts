import app from "./app";
import config from "./config/env";
import { testDatabaseConnection } from "./config/db";

const startServer = async (): Promise<void> => {
  try {
    await testDatabaseConnection();

    app.listen(config.port, () => {
      console.log(`EventHive server running on port ${config.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", (error as Error).message);
    process.exit(1);
  }
};

// On Vercel the app runs as a serverless function (see api/index.js),
// so we only start a long-running server locally.
if (!process.env.VERCEL) {
  startServer();
}

export default app;
