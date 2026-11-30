import { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { AuthService } from "./auth.service";
import { SignupInput } from "./auth.validation";

const signup = async (req: Request, res: Response): Promise<void> => {
  const user = await AuthService.signup(req.body as SignupInput);

  sendResponse(res, {
    statusCode: 201,
    message: "User registered successfully",
    data: user,
  });
};

export const AuthController = {
  signup,
};
