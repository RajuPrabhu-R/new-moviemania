import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import Lenis from "@studio-freight/lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SmoothScrollContext = createContext({ lenis: null, scrollToTop: () => {} });

export const useSmoothScroll = () => useContext(SmoothScrollContext);

const isOverlayPath = (path) =>
  path.startsWith("/watch/") || path.startsWith("/movie/");

export const SmoothScrollProvider = ({ children }) => {
  const { pathname, search } = useLocation();
  const navigationType = useNavigationType();
  const lenisRef = useRef(null);
  const [lenisInstance, setLenisInstance] = useState(null);
  const scrollPositionsRef = useRef(new Map());
  const prevRouteRef = useRef({ key: `${pathname}${search}`, pathname });

  const isOverlayRoute = isOverlayPath(pathname);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.35,
      infinite: false,
    });

    lenisRef.current = lenis;
    setLenisInstance(lenis);

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      setLenisInstance(null);
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isOverlayRoute) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isOverlayRoute]);

  useEffect(() => {
    const prev = prevRouteRef.current;
    const currentKey = `${pathname}${search}`;

    // Save scroll position when navigating away from a non-overlay page
    if (!isOverlayPath(prev.pathname) && prev.key !== currentKey) {
      scrollPositionsRef.current.set(prev.key, window.scrollY);
    }

    prevRouteRef.current = { key: currentKey, pathname };

    // Do not disturb underlying scroll when opening /movie or /watch overlays
    if (isOverlayPath(pathname)) {
      return;
    }

    const wasOverlay = isOverlayPath(prev.pathname);
    const savedY = scrollPositionsRef.current.get(currentKey);

    if (navigationType === "POP" || wasOverlay) {
      if (typeof savedY === "number" && savedY > 0) {
        requestAnimationFrame(() => {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(savedY, { immediate: true });
          } else {
            window.scrollTo({ top: savedY, left: 0, behavior: "instant" });
          }
        });
      }
    } else if (prev.key !== currentKey) {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }
    }

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(rafId);
  }, [pathname, search, navigationType]);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.0 });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const value = useMemo(
    () => ({ lenis: lenisInstance, scrollToTop }),
    [lenisInstance, scrollToTop]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
};
