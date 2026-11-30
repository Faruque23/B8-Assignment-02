import { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { AuthService } from "./auth.service";
import { LoginInput, SignupInput } from "./auth.validation";

const signup = async (req: Request, res: Response): Promise<void> => {
  const user = await AuthService.signup(req.body as SignupInput);

  sendResponse(res, {
    statusCode: 201,
    message: "User registered successfully",
    data: user,
  });
};

const login = async (req: Request, res: Response): Promise<void> => {
  const result = await AuthService.login(req.body as LoginInput);

  sendResponse(res, {
    statusCode: 200,
    message: "Login successful",
    data: result,
  });
};

export const AuthController = {
  signup,
  login,
};
