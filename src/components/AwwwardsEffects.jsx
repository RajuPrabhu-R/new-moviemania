import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

export const MagneticCursor = () => {
  const { pathname } = useLocation();
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const modeRef = useRef("default");
  const visibleRef = useRef(false);
  const [cursorMode, setCursorMode] = useState("default");
  const [isVisible, setIsVisible] = useState(false);

  const isPlayerRoute = pathname.startsWith("/watch/");

  useEffect(() => {
    if (isPlayerRoute || typeof window === "undefined") return;

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFinePointer || reducedMotion) return;

    let rafId = null;
    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;

    const setModeIfChanged = (nextMode) => {
      if (modeRef.current !== nextMode) {
        modeRef.current = nextMode;
        setCursorMode(nextMode);
      }
    };

    const setVisibleIfChanged = (nextVisible) => {
      if (visibleRef.current !== nextVisible) {
        visibleRef.current = nextVisible;
        setIsVisible(nextVisible);
      }
    };

    const onMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!visibleRef.current) {
        ringX = mouseX;
        ringY = mouseY;
        setVisibleIfChanged(true);
      }

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
      }

      const target = e.target;
      if (target && typeof target.closest === "function") {
        if (target.closest("iframe, video")) {
          setVisibleIfChanged(false);
          return;
        }
        const customEl = target.closest("[data-cursor]");
        if (customEl) {
          setModeIfChanged(customEl.getAttribute("data-cursor") || "pointer");
          return;
        }
        if (target.closest("a, button, [role='button'], input, select")) {
          setModeIfChanged("pointer");
          return;
        }
      }
      setModeIfChanged("default");
    };

    const onMouseLeave = () => {
      setVisibleIfChanged(false);
    };

    const loop = () => {
      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) {
        ringX += dx * 0.18;
        ringY += dy * 0.18;
        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    rafId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlayerRoute]);

  if (isPlayerRoute) return null;

  const isPill = cursorMode === "view" || cursorMode === "play" || cursorMode === "explore";
  const pillText =
    cursorMode === "play" ? "PLAY" : cursorMode === "explore" ? "EXPLORE" : "VIEW";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[9999] hidden lg:block transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Trailing magnetic ring / pill */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 flex items-center justify-center rounded-full border transition-[width,height,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          isPill
            ? "w-16 h-7 bg-white/95 text-black border-white shadow-[0_10px_30px_rgba(236,72,153,0.45)]"
            : cursorMode === "pointer"
            ? "w-10 h-10 bg-pink-500/15 border-pink-400/70 backdrop-blur-[1px]"
            : "w-7 h-7 bg-transparent border-white/35"
        }`}
      >
        {isPill && (
          <span className="text-[10px] font-extrabold tracking-[0.18em] text-black">
            {pillText}
          </span>
        )}
      </div>

      {/* Crisp center dot */}
      <div
        ref={dotRef}
        className={`fixed top-0 left-0 rounded-full bg-pink-500 transition-opacity duration-200 will-change-transform ${
          isPill ? "w-0 h-0 opacity-0" : "w-1.5 h-1.5 opacity-90"
        }`}
      />
    </div>
  );
};

export const ScrollProgressBar = () => {
  const { pathname } = useLocation();
  const barRef = useRef(null);
  const docHeightRef = useRef(0);

  const isOverlay = pathname.startsWith("/watch/") || pathname.startsWith("/movie/");

  useEffect(() => {
    if (isOverlay) return;

    let rafPending = false;

    const measure = () => {
      docHeightRef.current =
        document.documentElement.scrollHeight - window.innerHeight;
    };

    const updateProgress = () => {
      rafPending = false;
      if (!barRef.current) return;
      const docHeight = docHeightRef.current;
      const progress =
        docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      barRef.current.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateProgress);
      }
    };

    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    updateProgress();

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(onResize)
        : null;
    ro?.observe(document.documentElement);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [isOverlay, pathname]);

  if (isOverlay) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-[95] pointer-events-none bg-white/[0.04]"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
};
