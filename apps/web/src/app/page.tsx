"use client";

import Link from "next/link";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@stagepass/ui";

export default function Home() {
  return (
    <main className="min-h-screen bg-background p-6 md:p-10">
      <div className="mx-auto max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>StagePass Web</CardTitle>
            <CardDescription>
              Homepage will be built later. Auth is ready to use now.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button asChild>
              <Link href="/auth/login">Login</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/auth/register">Register</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
