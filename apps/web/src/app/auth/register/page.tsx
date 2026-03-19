"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Alert, AlertDescription } from "@stagepass/ui";
import { RegisterSchema } from "@stagepass/validators";
import { registerUser } from "@/lib/auth-api";
import { AuthShell } from "@/components/auth/auth-shell";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";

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

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const payload = {
      name: trimmedName,
      email: trimmedEmail,
      ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      password,
    };

    const validation = RegisterSchema.safeParse(payload);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      const path = firstIssue?.path?.join(".") || "form";
      setError(`${path}: ${firstIssue?.message ?? "Invalid input"}`);
      setLoading(false);
      return;
    }

    const result = await registerUser(validation.data);

    if (!result.success) {
      const validationMessage = getValidationMessage(result.error?.details);
      setError(validationMessage ?? result.error?.message ?? "Unable to register");
      setLoading(false);
      return;
    }

    router.push("/auth/login");
  }

  return (
    <AuthShell
      title="Create account"
      description="Get started with StagePass"
      footer={
        <>
          Already have an account?{" "}
          <Link className="underline" href="/auth/login">
            Login
          </Link>
        </>
      }
    >
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form className="grid gap-4" onSubmit={onSubmit}>
        <div className="grid gap-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            required
          />
        </div>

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

        <div className="grid gap-2">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input id="phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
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

        <Button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </Button>

        <SocialAuthButtons />
      </form>
    </AuthShell>
  );
}
