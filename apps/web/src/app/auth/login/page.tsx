"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, Input, Label, Alert, AlertDescription } from "@stagepass/ui";
import { loginUser } from "@/lib/auth-api";
import { AuthShell } from "@/components/auth/auth-shell";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [oauthProvider, setOauthProvider] = useState<string | null>(null);
  const [showOAuthSuccess, setShowOAuthSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthStatus = params.get("oauth");
    const provider = params.get("provider");

    setShowOAuthSuccess(oauthStatus === "success");
    setOauthProvider(provider);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const result = await loginUser({ email, password });

    if (!result.success) {
      setError(result.error?.message ?? "Unable to login");
      setLoading(false);
      return;
    }

    setSuccess("Logged in successfully.");
    setLoading(false);
  }

  return (
    <AuthShell
      title="Welcome back"
      description="Login to your StagePass account"
      footer={
        <>
          New here?{" "}
          <Link className="underline" href="/auth/register">
            Create account
          </Link>
        </>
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

      {showOAuthSuccess ? (
        <Alert>
          <AlertDescription>
            {`Signed in with ${oauthProvider ?? "social provider"}. Continue with your account.`}
          </AlertDescription>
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
            placeholder="you@example.com"
            required
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
            required
          />
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </Button>

        <Link className="text-sm underline" href="/auth/forgot-password">
          Forgot password?
        </Link>

        <SocialAuthButtons />
      </form>
    </AuthShell>
  );
}
