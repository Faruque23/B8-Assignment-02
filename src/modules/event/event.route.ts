import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import validateRequest from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/commonSchemas";
import { EventController } from "./event.controller";
import { createEventSchema, getEventsQuerySchema } from "./event.validation";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validateRequest({ body: createEventSchema }),
  EventController.createEvent,
);

router.get("/", validateRequest({ query: getEventsQuerySchema }), EventController.getAllEvents);

router.get("/:id", validateRequest({ params: idParamSchema }), EventController.getEventById);

export const EventRoutes = router;
