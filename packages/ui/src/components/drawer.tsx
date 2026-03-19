import * as React from "react";
import { cn } from "../lib/utils";

interface DrawerProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  direction?: "top" | "bottom" | "left" | "right";
}

const Drawer = React.forwardRef<HTMLDivElement, DrawerProps>(
  ({ className, open, onOpenChange, direction = "right", children, ...props }, ref) => {
    React.useEffect(() => {
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape" && open) {
          onOpenChange?.(false);
        }
      };

      if (open) {
        document.addEventListener("keydown", handleEscape);
        document.body.style.overflow = "hidden";
      }

      return () => {
        document.removeEventListener("keydown", handleEscape);
        document.body.style.overflow = "";
      };
    }, [open, onOpenChange]);

    const directionClasses = {
      top: "top-0 left-0 right-0 w-full h-auto translate-y-0",
      bottom: "bottom-0 left-0 right-0 h-auto translate-y-0",
      left: "top-0 left-0 h-full w-auto -translate-x-0",
      right: "top-0 right-0 h-full w-auto translate-x-0",
    };

    const animationClasses = {
      top: open ? "animate-in slide-in-from-top" : "animate-out slide-out-to-top",
      bottom: open ? "animate-in slide-in-from-bottom" : "animate-out slide-out-to-bottom",
      left: open ? "animate-in slide-in-from-left" : "animate-out slide-out-to-left",
      right: open ? "animate-in slide-in-from-right" : "animate-out slide-out-to-right",
    };

    return (
      <>
        {open && (
          <div
            className="fixed inset-0 z-50 bg-black/50"
            onClick={() => onOpenChange?.(false)}
          />
        )}
        <div
          ref={ref}
          className={cn(
            "fixed z-50 bg-background shadow-lg",
            directionClasses[direction],
            animationClasses[direction],
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </>
    );
  }
);
Drawer.displayName = "Drawer";

const DrawerTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean }
>(({ className, children, ...props }, ref) => {
  return (
    <button
      ref={ref}
      className={cn("", className)}
      {...props}
    >
      {children}
    </button>
  );
});
DrawerTrigger.displayName = "DrawerTrigger";

const DrawerContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("p-6", className)}
      {...props}
    >
      {children}
    </div>
  );
});
DrawerContent.displayName = "DrawerContent";

const DrawerHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-2 text-center sm:text-left",
      className,
    )}
    {...props}
  />
);
DrawerHeader.displayName = "DrawerHeader";

const DrawerFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className,
    )}
    {...props}
  />
);
DrawerFooter.displayName = "DrawerFooter";

const DrawerTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h2
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className,
    )}
    {...props}
  />
));
DrawerTitle.displayName = "DrawerTitle";

const DrawerDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DrawerDescription.displayName = "DrawerDescription";

export {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
