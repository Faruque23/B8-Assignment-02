import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import validateRequest from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/commonSchemas";
import { BookingController } from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.post(
  "/",
  auth("attendee", "organizer"),
  validateRequest({ body: createBookingSchema }),
  BookingController.createBooking,
);

router.get("/", auth(), BookingController.getMyBookings);

router.patch(
  "/:id/cancel",
  auth(),
  validateRequest({ params: idParamSchema }),
  BookingController.cancelBooking,
);

export const BookingRoutes = router;
