import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductSearchBar from "./ProductSearchBar";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 5000;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event) => setReduced(event.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  return reduced;
}

function HeroCarousel({
  slides = [],
  title = "Cloth cut in Gondar, worn across Ethiopia.",
  subtitle = "Clothing for men, women and kids from the Abay Garment factory. Choose a store to shop, or order in bulk for your team.",
}) {
  const validSlides = (slides || []).filter((slide) => slide?.image);
  const slideCount = validSlides.length;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    setCurrentSlide((prev) => (slideCount > 0 ? prev % slideCount : 0));
  }, [slideCount]);

  useEffect(() => {
    if (slideCount <= 1 || paused || prefersReducedMotion) return undefined;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slideCount);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [slideCount, paused, prefersReducedMotion]);

  const goToSlide = (index) => {
    if (slideCount === 0) return;
    setCurrentSlide(((index % slideCount) + slideCount) % slideCount);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Abay Garment highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="grid items-center gap-10 bg-background py-10 md:py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16"
    >
      <div>
        <h1 className="font-display text-4xl leading-[1.08] text-primary sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
          {subtitle}
        </p>
        <ProductSearchBar />
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <a href="#stores">Shop by store</a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href="#bulk-orders">Bulk &amp; corporate orders</a>
          </Button>
        </div>
      </div>

      <div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-secondary sm:aspect-[5/6]">
          {slideCount === 0 ? (
            <div className="flex h-full items-center justify-center font-display text-7xl text-primary/15">
              አባይ
            </div>
          ) : (
            validSlides.map((slide, index) => (
              <img
                src={slide.image}
                key={slide._id || slide.image || index}
                aria-hidden={index !== currentSlide}
                className={cn(
                  "absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none",
                  index === currentSlide ? "opacity-100" : "opacity-0"
                )}
                alt={slide?.title || `Abay Garment collection, picture ${index + 1}`}
                loading={index === 0 ? "eager" : "lazy"}
              />
            ))
          )}
        </div>
        {slideCount > 1 && (
          <div className="mt-3 flex items-center justify-between">
            <div className="flex gap-1">
              {validSlides.map((slide, index) => (
                <button
                  key={slide._id || slide.image || index}
                  type="button"
                  onClick={() => goToSlide(index)}
                  aria-label={`Show picture ${index + 1} of ${slideCount}`}
                  aria-current={index === currentSlide ? "true" : undefined}
                  className="group py-3"
                >
                  <span
                    className={cn(
                      "block h-1.5 w-8 rounded-sm transition-colors",
                      index === currentSlide
                        ? "bg-primary"
                        : "bg-border group-hover:bg-muted-foreground"
                    )}
                  />
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous picture"
                onClick={() => goToSlide(currentSlide - 1)}
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next picture"
                onClick={() => goToSlide(currentSlide + 1)}
              >
                <ChevronRightIcon className="h-5 w-5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default HeroCarousel;
