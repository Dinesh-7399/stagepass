import * as React from "react";
import {
  AreaChart as RechartsAreaChart,
  BarChart as RechartsBarChart,
  LineChart as RechartsLineChart,
  PieChart as RechartsPieChart,
  CartesianGrid as RechartsCartesianGrid,
  XAxis as RechartsXAxis,
  YAxis as RechartsYAxis,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  Area as RechartsArea,
  Bar as RechartsBar,
  Line as RechartsLine,
  Cell as RechartsCell,
  Pie as RechartsPie,
  ResponsiveContainer,
} from "recharts";
import { cn } from "../lib/utils";

interface ChartConfig {
  [key: string]: {
    color?: string;
    label?: string;
  };
}

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null);

const useChart = () => {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error("useChart must be used within a ChartProvider");
  }
  return context;
};

interface ChartContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  config: ChartConfig;
}

const ChartContainer = React.forwardRef<HTMLDivElement, ChartContainerProps>(
  ({ className, config, children, ...props }, ref) => {
    return (
      <ChartContext.Provider value={{ config }}>
        <div ref={ref} className={cn("w-full h-full", className)} {...props}>
          <ResponsiveContainer width="100%" height="100%">
            {children as React.ReactElement}
          </ResponsiveContainer>
        </div>
      </ChartContext.Provider>
    );
  },
);
ChartContainer.displayName = "ChartContainer";

const ChartArea = RechartsArea;
const ChartBar = RechartsBar;
const ChartCartesianGrid = RechartsCartesianGrid;
const ChartCell = RechartsCell;
const ChartLegend = RechartsLegend;
const ChartLine = RechartsLine;
const ChartPie = RechartsPie;
const ChartXAxis = RechartsXAxis;
const ChartYAxis = RechartsYAxis;
const ChartTooltip = RechartsTooltip;

export {
  ChartContainer,
  ChartArea,
  ChartBar,
  ChartCartesianGrid,
  ChartCell,
  ChartLegend,
  ChartLine,
  ChartPie,
  ChartXAxis,
  ChartYAxis,
  ChartTooltip,
  useChart,
};

export type { ChartConfig };
