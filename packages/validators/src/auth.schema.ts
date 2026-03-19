import { z } from "zod";

export const RegisterSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/).optional(),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, "Must contain uppercase")
    .regex(/[0-9]/, "Must contain number")
    .regex(/[^A-Za-z0-9]/, "Must contain special character"),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/, "Must contain uppercase")
    .regex(/[0-9]/, "Must contain number")
    .regex(/[^A-Za-z0-9]/, "Must contain special character"),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().optional(), // optional: web sends via cookie, mobile via body
});

export const VerifyEmailTokenParamSchema = z.object({
  token: z.string().min(1),
});

export const ResendVerificationSchema = z.object({
  email: z.string().email(),
});

export const DeviceTokenSchema = z.object({
  token: z.string().min(20),
  platform: z.enum(["IOS", "ANDROID"]),
});

export const RemoveDeviceTokenSchema = z.object({
  token: z.string().min(20),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;
export type VerifyEmailTokenParamInput = z.infer<typeof VerifyEmailTokenParamSchema>;
export type ResendVerificationInput = z.infer<typeof ResendVerificationSchema>;
export type DeviceTokenInput = z.infer<typeof DeviceTokenSchema>;
export type RemoveDeviceTokenInput = z.infer<typeof RemoveDeviceTokenSchema>;
