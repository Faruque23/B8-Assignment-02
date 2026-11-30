import { Request, Response } from "express";
import getAuthUser from "../../utils/getAuthUser";
import sendResponse from "../../utils/sendResponse";
import { EventService } from "./event.service";
import { CreateEventInput, GetEventsQuery } from "./event.validation";

const createEvent = async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req);
  const event = await EventService.createEvent(req.body as CreateEventInput, user.id);

  sendResponse(res, {
    statusCode: 201,
    message: "Event created successfully",
    data: event,
  });
};

const getAllEvents = async (req: Request, res: Response): Promise<void> => {
  const { search } = req.query as GetEventsQuery;
  const events = await EventService.getAllEvents(search);

  sendResponse(res, {
    statusCode: 200,
    message: "Events retrieved successfully",
    data: events,
  });
};

const getEventById = async (req: Request, res: Response): Promise<void> => {
  const event = await EventService.getEventById(Number(req.params.id));

  sendResponse(res, {
    statusCode: 200,
    message: "Event retrieved successfully",
    data: event,
  });
};

export const EventController = {
  createEvent,
  getAllEvents,
  getEventById,
};
