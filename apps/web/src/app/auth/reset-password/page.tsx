"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Alert, AlertDescription } from "@stagepass/ui";
import { ResetPasswordSchema } from "@stagepass/validators";
import { resetPassword } from "@/lib/auth-api";
import { AuthShell } from "@/components/auth/auth-shell";

function getValidationMessage(details: unknown): string | null {
  if (!details || typeof details !== "object") {
    return null;
  }

  const fieldErrors = details as Record<string, unknown>;
  for (const [field, value] of Object.entries(fieldErrors)) {
    if (Array.isArray(value) && value.length > 0 && typeof value[0] === "string") {
      return `${field}: ${value[0]}`;
    }
  }

  return null;
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryToken = params.get("token") ?? "";
    setToken(queryToken);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("confirmPassword: passwords do not match");
      setLoading(false);
      return;
    }

    const payload = {
      token: token.trim(),
      password,
    };

    const validation = ResetPasswordSchema.safeParse(payload);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      const path = firstIssue?.path?.join(".") || "form";
      setError(`${path}: ${firstIssue?.message ?? "Invalid input"}`);
      setLoading(false);
      return;
    }

    const result = await resetPassword(validation.data);
    if (!result.success) {
      const validationMessage = getValidationMessage(result.error?.details);
      setError(validationMessage ?? result.error?.message ?? "Unable to reset password");
      setLoading(false);
      return;
    }

    setSuccess(result.data?.message ?? "Password updated successfully.");
    setLoading(false);

    window.setTimeout(() => {
      router.push("/auth/login");
    }, 1200);
  }

  return (
    <AuthShell
      title="Reset password"
      description="Set your new password"
      footer={
        <Link className="underline" href="/auth/login">
          Back to login
        </Link>
      }
    >
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {success ? (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      ) : null}

      <form className="grid gap-4" onSubmit={onSubmit}>
        <div className="grid gap-2">
          <Label htmlFor="token">Reset token</Label>
          <Input
            id="token"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            required
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            title="At least 8 chars, with uppercase, number, and special character"
            required
          />
          <p className="text-xs text-muted-foreground">
            Use at least 8 characters with 1 uppercase letter, 1 number, and 1 special character.
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? "Updating..." : "Update password"}
        </Button>
      </form>
    </AuthShell>
  );
}
