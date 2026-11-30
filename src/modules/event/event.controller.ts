import { Request, Response } from "express";
import getAuthUser from "../../utils/getAuthUser";
import sendResponse from "../../utils/sendResponse";
import { EventService } from "./event.service";
import { CreateEventInput, GetEventsQuery, UpdateEventInput } from "./event.validation";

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

const updateEvent = async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req);
  const event = await EventService.updateEvent(
    Number(req.params.id),
    req.body as UpdateEventInput,
    user,
  );

  sendResponse(res, {
    statusCode: 200,
    message: "Event updated successfully",
    data: event,
  });
};

const deleteEvent = async (req: Request, res: Response): Promise<void> => {
  const user = getAuthUser(req);
  await EventService.deleteEvent(Number(req.params.id), user);

  sendResponse(res, {
    statusCode: 200,
    message: "Event deleted successfully",
    data: null,
  });
};

export const EventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
