import { Request, Response } from "express";
import getAuthUser from "../../utils/getAuthUser";
import sendResponse from "../../utils/sendResponse";
import { BookingService } from "./booking.service";
import { CreateBookingInput } from "./booking.validation";

const createBooking = async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req);
  const booking = await BookingService.createBooking(req.body as CreateBookingInput, user);

  sendResponse(res, {
    statusCode: 201,
    message: "Tickets booked successfully",
    data: booking,
  });
};

const getMyBookings = async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req);
  const bookings = await BookingService.getMyBookings(user.id);

  sendResponse(res, {
    statusCode: 200,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

const cancelBooking = async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req);
  const booking = await BookingService.cancelBooking(Number(req.params.id), user);

  sendResponse(res, {
    statusCode: 200,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const BookingController = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
