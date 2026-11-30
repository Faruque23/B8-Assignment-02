import express, { Application, Request, Response } from "express";
import cors from "cors";
import { globalErrorHandler, notFoundHandler } from "./middleware/error.middleware";

const app: Application = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
  });
});

// Module routes are mounted here in later parts

app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
