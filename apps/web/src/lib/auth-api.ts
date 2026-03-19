import type { ForgotPasswordInput, RegisterInput, ResetPasswordInput } from "@stagepass/validators";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api/v1";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

type AuthResponse<T> = {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
};

async function apiPost<T>(path: string, body: Record<string, unknown>): Promise<AuthResponse<T>> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const json = (await response.json()) as AuthResponse<T>;
  if (!response.ok) {
    return {
      success: false,
      error: json.error ?? {
        code: "REQUEST_FAILED",
        message: "Request failed",
      },
    };
  }

  return json;
}

export async function registerUser(payload: RegisterInput) {
  return apiPost<{ id: string; email: string }>("/auth/register", payload);
}

export async function loginUser(payload: { email: string; password: string }) {
  return apiPost<{ tokens: { accessToken: string; refreshToken: string } }>("/auth/login", payload);
}

export async function forgotPassword(payload: ForgotPasswordInput) {
  return apiPost<{ message: string }>("/auth/forgot-password", payload);
}

export async function resetPassword(payload: ResetPasswordInput) {
  return apiPost<{ message: string }>("/auth/reset-password", payload);
}

export function getOAuthUrl(provider: "google" | "facebook") {
  return `${API_ORIGIN}/api/v1/auth/${provider}`;
}
