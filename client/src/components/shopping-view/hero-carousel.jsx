import { useEffect, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ShieldCheck, Truck } from "lucide-react";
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
  title = "Welcome to Abay Garment Shopping",
  subtitle = "Discover quality products, bulk deals, and more from Ethiopia’s leading industrial group.",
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
      className="relative h-[500px] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 shadow-xl sm:h-[520px] md:rounded-3xl lg:h-[560px]"
    >
      {slideCount > 0 ? (
        validSlides.map((slide, index) => (
          <img
            src={slide.image}
            key={slide._id || slide.image || index}
            aria-hidden={index !== currentSlide}
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-all duration-1000",
              index === currentSlide ? "scale-100 opacity-100" : "scale-105 opacity-0"
            )}
            alt={slide?.title || `Promotional banner ${index + 1}`}
          />
        ))
      ) : (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-indigo-400/25 blur-3xl" />
          <div className="absolute right-1/4 top-1/3 h-48 w-48 rounded-full bg-sky-300/20 blur-2xl" />
        </div>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 z-10 bg-gradient-to-r from-black/75 via-black/45 to-black/10"
      />

      <div className="relative z-20 mx-auto flex h-full max-w-5xl flex-col items-center justify-center px-4 pb-10 text-center sm:px-8 sm:pb-8">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-blue-50 backdrop-blur-sm">
          <ShieldCheck className="h-4 w-4" />
          Factory-direct quality
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-lg sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base font-medium text-blue-100 sm:text-lg lg:text-xl">
          {subtitle}
        </p>

        <div className="mt-2 w-full">
          <ProductSearchBar />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="bg-[#ffffff] text-blue-800 hover:bg-blue-50 hover:text-blue-900">
            <a href="#stores">Shop by store</a>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-white/60 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <a href="#bulk-orders">
              <Truck className="mr-2 h-4 w-4" />
              Bulk &amp; corporate orders
            </a>
          </Button>
        </div>
      </div>

      {slideCount > 1 && (
        <>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Previous slide"
            onClick={() => goToSlide(currentSlide - 1)}
            className="absolute left-3 top-1/2 z-30 hidden -translate-y-1/2 rounded-full bg-white/90 text-gray-900 shadow-md hover:bg-white sm:left-5 sm:inline-flex"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Next slide"
            onClick={() => goToSlide(currentSlide + 1)}
            className="absolute right-3 top-1/2 z-30 hidden -translate-y-1/2 rounded-full bg-white/90 text-gray-900 shadow-md hover:bg-white sm:right-5 sm:inline-flex"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </Button>
          <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/30 px-2 py-1 backdrop-blur-sm">
            {validSlides.map((slide, index) => (
              <button
                key={slide._id || slide.image || index}
                type="button"
                onClick={() => goToSlide(index)}
                aria-label={`Go to slide ${index + 1} of ${slideCount}`}
                aria-current={index === currentSlide ? "true" : undefined}
                className="flex h-6 items-center justify-center px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span
                  className={cn(
                    "block h-2 rounded-full transition-all duration-300",
                    index === currentSlide ? "w-6 bg-white" : "w-2 bg-white/50"
                  )}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default HeroCarousel;
