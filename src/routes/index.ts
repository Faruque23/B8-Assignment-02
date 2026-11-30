import { Router } from "express";
import { AuthRoutes } from "../modules/auth/auth.route";
import { EventRoutes } from "../modules/event/event.route";
import { BookingRoutes } from "../modules/booking/booking.route";

const router = Router();

const moduleRoutes = [
  { path: "/auth", route: AuthRoutes },
  { path: "/events", route: EventRoutes },
  { path: "/bookings", route: BookingRoutes },
];

moduleRoutes.forEach(({ path, route }) => router.use(path, route));

export default router;
