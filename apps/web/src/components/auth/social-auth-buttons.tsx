"use client";

import { Button } from "@stagepass/ui";
import { getOAuthUrl } from "@/lib/auth-api";

export function SocialAuthButtons() {
  return (
    <div className="grid gap-3">
      <p className="text-center text-xs text-muted-foreground">or continue with</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => {
            window.location.href = getOAuthUrl("google");
          }}
        >
          Continue with Google
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => {
            window.location.href = getOAuthUrl("facebook");
          }}
        >
          Continue with Facebook
        </Button>
      </div>
    </div>
  );
}
