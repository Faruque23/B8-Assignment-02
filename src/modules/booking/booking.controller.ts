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

export const BookingController = {
  createBooking,
};
