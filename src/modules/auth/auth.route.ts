import { Router } from "express";
import validateRequest from "../../middleware/validate.middleware";
import { AuthController } from "./auth.controller";
import { loginSchema, signupSchema } from "./auth.validation";

const router = Router();

router.post("/signup", validateRequest({ body: signupSchema }), AuthController.signup);
router.post("/login", validateRequest({ body: loginSchema }), AuthController.login);

export const AuthRoutes = router;
