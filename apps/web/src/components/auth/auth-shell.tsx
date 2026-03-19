"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@stagepass/ui";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {children}
            {footer ? <div className="text-sm text-muted-foreground">{footer}</div> : null}
            <p className="text-center text-xs text-muted-foreground">
              <Link className="underline" href="/">
                Back to app
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
