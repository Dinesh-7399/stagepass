import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import { rateLimiter } from "../../middleware/rateLimiter.middleware.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import {
  DeviceTokenSchema,
  RemoveDeviceTokenSchema,
  RegisterSchema,
  LoginSchema,
  RefreshTokenSchema,
  ForgotPasswordSchema,
  ResendVerificationSchema,
  ResetPasswordSchema,
  VerifyEmailTokenParamSchema,
} from "@stagepass/validators";
import {
  facebookAuth,
  facebookAuthCallback,
  googleAuth,
  googleAuthCallback,
  registerDeviceToken,
  register,
  removeDeviceToken,
  resendVerificationEmail,
  verifyEmail,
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
authRouter.post("/resend-verification", strictAuthLimiter, validate(ResendVerificationSchema), resendVerificationEmail);
authRouter.get("/verify-email/:token", validate({ params: VerifyEmailTokenParamSchema }), verifyEmail);
authRouter.post("/login", loginLimiter, validate(LoginSchema), login);
authRouter.get("/google", googleAuth);
authRouter.get("/google/callback", googleAuthCallback);
authRouter.get("/facebook", facebookAuth);
authRouter.get("/facebook/callback", facebookAuthCallback);
authRouter.post("/refresh", validate(RefreshTokenSchema), refresh);
authRouter.post("/logout", logout);
authRouter.post("/device-token", authenticate, validate(DeviceTokenSchema), registerDeviceToken);
authRouter.delete("/device-token", authenticate, validate(RemoveDeviceTokenSchema), removeDeviceToken);
authRouter.post("/forgot-password", strictAuthLimiter, validate(ForgotPasswordSchema), forgotPassword);
authRouter.post("/reset-password", strictAuthLimiter, validate(ResetPasswordSchema), resetPassword);

