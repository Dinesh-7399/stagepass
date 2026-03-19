import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../lib/utils";
import { buttonVariants } from "./button";

type CarouselApi = ReturnType<typeof useEmblaCarousel>[1];
type CarouselOptions = Parameters<typeof useEmblaCarousel>[0];
type CarouselPlugin = NonNullable<Parameters<typeof useEmblaCarousel>[1]>;

type CarouselProps = {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?: "horizontal" | "vertical";
  setApi?: (api: CarouselApi) => void;
};

const Carousel = React.forwardRef<
  HTMLDivElement,
  CarouselProps & React.HTMLAttributes<HTMLDivElement>
>(({ orientation = "horizontal", opts, setApi, plugins, className, children, ...props }, ref) => {
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
    },
    plugins,
  );
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);

  const onSelect = React.useCallback((api: CarouselApi) => {
    if (!api) return;
    setCanScrollPrev(api.canScrollPrev());
    setCanScrollNext(api.canScrollNext());
  }, []);

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev();
  }, [api]);

  const scrollNext = React.useCallback(() => {
    api?.scrollNext();
  }, [api]);

  React.useEffect(() => {
    if (!api || !setApi) return;
    setApi(api);
  }, [api, setApi]);

  React.useEffect(() => {
    if (!api) return;
    onSelect(api);
    api.on("reInit", onSelect);
    api.on("select", onSelect);
    return () => {
      api?.off("select", onSelect);
    };
  }, [api, onSelect]);

  return (
    <div
      ref={ref}
      className={cn("relative", className)}
      role="region"
      aria-roledescription="carousel"
      {...props}
    >
      <div ref={carouselRef} className="overflow-hidden">
        <div className={cn("flex", orientation === "horizontal" ? "-ml-4" : "-mt-4 flex-col")}>
          {React.Children.map(children, (child) => (
            <div
              className={cn(
                "min-w0 flex-[0_0_100%]",
                orientation === "horizontal" ? "pl-4" : "pt-4",
              )}
            >
              {child}
            </div>
          ))}
        </div>
      </div>
      <button
        onClick={scrollPrev}
        className={cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "absolute h-8 w-8 touch-manipulation rounded-full",
          orientation === "horizontal"
            ? "left-0 top-1/2 -translate-y-1/2 -translate-x-1/2"
            : "top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90",
        )}
        disabled={!canScrollPrev}
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="sr-only">Previous slide</span>
      </button>
      <button
        onClick={scrollNext}
        className={cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "absolute h-8 w-8 touch-manipulation rounded-full",
          orientation === "horizontal"
            ? "right-0 top-1/2 -translate-y-1/2 translate-x-1/2"
            : "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-90",
        )}
        disabled={!canScrollNext}
      >
        <ChevronRight className="h-4 w-4" />
        <span className="sr-only">Next slide</span>
      </button>
    </div>
  );
});
Carousel.displayName = "Carousel";

const CarouselContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("flex", className)} {...props} />,
);
CarouselContent.displayName = "CarouselContent";

const CarouselItem = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      role="group"
      aria-roledescription="slide"
      className={cn("min-w0 flex-[0_0_100%]", className)}
      {...props}
    />
  ),
);
CarouselItem.displayName = "CarouselItem";

export { Carousel, CarouselContent, CarouselItem };
export type { CarouselApi, CarouselOptions, CarouselPlugin };
