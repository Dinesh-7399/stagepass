"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, Input, Label, Alert, AlertDescription } from "@stagepass/ui";
import { forgotPassword } from "@/lib/auth-api";
import { AuthShell } from "@/components/auth/auth-shell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const result = await forgotPassword({ email });
    if (!result.success) {
      setError(result.error?.message ?? "Unable to send reset link");
      setLoading(false);
      return;
    }

    setSuccess(result.data?.message ?? "If the account exists, a reset link has been sent.");
    setLoading(false);
  }

  return (
    <AuthShell
      title="Forgot password"
      description="We will send you a reset link"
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
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? "Sending..." : "Send reset link"}
        </Button>
      </form>
    </AuthShell>
  );
}
