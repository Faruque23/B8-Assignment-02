import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import validateRequest from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/commonSchemas";
import { EventController } from "./event.controller";
import { createEventSchema, getEventsQuerySchema, updateEventSchema } from "./event.validation";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validateRequest({ body: createEventSchema }),
  EventController.createEvent,
);

router.get("/", validateRequest({ query: getEventsQuerySchema }), EventController.getAllEvents);

router.get("/:id", validateRequest({ params: idParamSchema }), EventController.getEventById);

// Any logged-in user passes here so the service can return 404 before 403.
// The service then allows only the organizer who owns the event.
router.patch(
  "/:id",
  auth(),
  validateRequest({ params: idParamSchema, body: updateEventSchema }),
  EventController.updateEvent,
);

router.delete(
  "/:id",
  auth(),
  validateRequest({ params: idParamSchema }),
  EventController.deleteEvent,
);

export const EventRoutes = router;
