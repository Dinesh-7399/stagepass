import * as React from "react";
import { cn } from "../lib/utils";

interface InputGroupProps extends React.HTMLAttributes<HTMLDivElement> {}

const InputGroup = React.forwardRef<HTMLDivElement, InputGroupProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex w-full items-center", className)}
      {...props}
    />
  )
);
InputGroup.displayName = "InputGroup";

interface InputGroupLeftProps extends React.HTMLAttributes<HTMLSpanElement> {}

const InputGroupLeft = React.forwardRef<HTMLSpanElement, InputGroupLeftProps>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        "flex items-center rounded-l-md border border-r-0 bg-muted px-3 py-2 text-sm text-muted-foreground",
        className,
      )}
      {...props}
    />
  )
);
InputGroupLeft.displayName = "InputGroupLeft";

interface InputGroupRightProps extends React.HTMLAttributes<HTMLSpanElement> {}

const InputGroupRight = React.forwardRef<HTMLSpanElement, InputGroupRightProps>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        "flex items-center rounded-r-md border border-l-0 bg-muted px-3 py-2 text-sm text-muted-foreground",
        className,
      )}
      {...props}
    />
  )
);
InputGroupRight.displayName = "InputGroupRight";

export { InputGroup, InputGroupLeft, InputGroupRight };
