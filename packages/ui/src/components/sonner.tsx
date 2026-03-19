import * as React from "react";
import { toast, Toaster } from "sonner";
import { cn } from "../lib/utils";

type SonnerProps = React.ComponentProps<typeof Toaster>;

const Sonner = React.forwardRef<React.ElementRef<typeof Toaster>, SonnerProps>(
  ({ className, ...props }, ref) => {
    return (
      <Toaster
        ref={ref}
        className={cn("toaster group", className)}
        toastOptions={{
          classNames: {
            toast:
              "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
            description: "group-[.toast]:text-muted-foreground",
            actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
            cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          },
        }}
        {...props}
      />
    );
  },
);
Sonner.displayName = "Sonner";

export { Sonner, toast };
