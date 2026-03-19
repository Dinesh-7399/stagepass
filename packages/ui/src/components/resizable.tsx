import * as React from "react";
import { cn } from "../lib/utils";

interface ResizablePanelGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: "horizontal" | "vertical";
}

const ResizablePanelGroup = React.forwardRef<HTMLDivElement, ResizablePanelGroupProps>(
  ({ className, direction = "horizontal", ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("flex", direction === "horizontal" ? "flex-row" : "flex-col", className)}
        {...props}
      />
    );
  },
);
ResizablePanelGroup.displayName = "ResizablePanelGroup";

interface ResizablePanelProps extends React.HTMLAttributes<HTMLDivElement> {
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
}

const ResizablePanel = React.forwardRef<HTMLDivElement, ResizablePanelProps>(
  ({ className, defaultSize = 50, minSize = 25, maxSize = 75, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("flex-1", className)}
        style={{
          flexBasis: `${defaultSize}%`,
          minWidth: minSize ? `${minSize}%` : undefined,
          minHeight: minSize ? `${minSize}%` : undefined,
          maxWidth: maxSize ? `${maxSize}%` : undefined,
          maxHeight: maxSize ? `${maxSize}%` : undefined,
        }}
        {...props}
      />
    );
  },
);
ResizablePanel.displayName = "ResizablePanel";

interface ResizableHandleProps extends React.HTMLAttributes<HTMLDivElement> {
  withHandle?: boolean;
}

const ResizableHandle = React.forwardRef<HTMLDivElement, ResizableHandleProps>(
  ({ className, withHandle = false, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("relative flex items-center justify-center", className)}
        {...props}
      >
        {withHandle && <div className="h-4 w-1 rounded-full bg-border" />}
      </div>
    );
  },
);
ResizableHandle.displayName = "ResizableHandle";

export { ResizablePanelGroup, ResizablePanel, ResizableHandle };
