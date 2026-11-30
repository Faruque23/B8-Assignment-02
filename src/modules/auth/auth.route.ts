import { Router } from "express";
import validateRequest from "../../middleware/validate.middleware";
import { AuthController } from "./auth.controller";
import { signupSchema } from "./auth.validation";

const router = Router();

router.post("/signup", validateRequest({ body: signupSchema }), AuthController.signup);

export const AuthRoutes = router;
