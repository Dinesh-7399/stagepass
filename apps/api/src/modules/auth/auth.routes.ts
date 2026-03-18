import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import { rateLimiter } from "../../middleware/rateLimiter.middleware.js";
import {
  RegisterSchema,
  LoginSchema,
  RefreshTokenSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema
} from "@stagepass/validators";
import {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword
} from "./auth.controller.js";

export const authRouter: Router = Router();

const strictAuthLimiter = rateLimiter({
  windowMs: 60 * 1000,
  max: 5,
  keyPrefix: "rl:auth:strict:",
});

const loginLimiter = rateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  keyPrefix: "rl:auth:login:",
});

authRouter.post("/register", validate(RegisterSchema), register);
authRouter.post("/login", loginLimiter, validate(LoginSchema), login);
authRouter.post("/refresh", validate(RefreshTokenSchema), refresh);
authRouter.post("/logout", logout);
authRouter.post("/forgot-password", strictAuthLimiter, validate(ForgotPasswordSchema), forgotPassword);
authRouter.post("/reset-password", strictAuthLimiter, validate(ResetPasswordSchema), resetPassword);

