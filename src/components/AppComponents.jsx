import React, { useEffect, useState, useRef, useCallback } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import {
  Star,
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ChevronUp,
  Home,
  Flame,
  Tv,
  Clapperboard,
  User,
  EyeOff,
  Eye,
  ArrowRight,
} from "lucide-react";
import { MovieCardSkeleton } from "../HeroAndMovieCardSkeletons/MovieCardSkeleton.jsx";
import { createSlug } from "../utils/helpers";
import { HistoryRowCard, MovieCard, TrendingMovieCard } from "./MovieCards.jsx";
import { useAuth } from "../AuthContext.jsx";
import { useSmoothScroll } from "./SmoothScrollProvider.jsx";

// ─── AMBIENT BACKGROUND ────────────────────────────────────────────────────────
export const AmbientBackdrop = () => (
  <div
    className="fixed inset-0 z-0 pointer-events-none cinema-grain"
    style={{
      backgroundImage:
        "radial-gradient(ellipse 75% 45% at 18% 8%, rgba(236,72,153,0.10), transparent 55%), radial-gradient(ellipse 65% 45% at 85% 22%, rgba(168,85,247,0.11), transparent 55%), radial-gradient(ellipse 60% 45% at 50% 92%, rgba(99,102,241,0.06), transparent 60%)",
    }}
  />
);

// ─── DESKTOP SIDE RAIL NAVIGATION ─────────────────────────────────────────────
export const TopNavBar = React.memo(({ isBlurEnabled, setIsBlurEnabled }) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [showAgePrompt, setShowAgePrompt] = useState(false);

  const isActive = (path) => {
    if (path.includes("?")) {
      const [base, query] = path.split("?");
      const param = new URLSearchParams(query).get("view");
      return location.pathname === base && searchParams.get("view") === param;
    }
    return location.pathname === path && !searchParams.get("view") && !searchParams.get("genre");
  };

  const navItems = [
    { label: "Search", icon: Search, path: "/search" },
    { label: "Home", icon: Home, path: "/" },
    { label: "Trending", icon: Flame, path: "/?view=trending" },
    { label: "Series", icon: Tv, path: "/?view=tv" },
    { label: "Movies", icon: Clapperboard, path: "/?view=animeMovies" },
    { label: "Profile", icon: User, path: "/profile" },
  ];

  const handleBlurToggleClick = () => {
    if (isBlurEnabled) {
      setShowAgePrompt(true);
    } else {
      setIsBlurEnabled(true);
    }
  };

  const handleConfirmAge = () => {
    setIsBlurEnabled(false);
    setShowAgePrompt(false);
  };

  return (
    <>
      <aside className="hidden lg:flex fixed top-0 left-0 h-screen w-20 z-50 flex-col items-center justify-between py-6">
        {/* Brand Emblem */}
        <Link
          to="/"
          title="MovieMania"
          aria-label="MovieMania Home"
          className="w-10 h-10 rounded-full bg-white/[0.06] border border-white/[0.12] flex items-center justify-center hover:border-pink-500/50 hover:scale-105 transition-all duration-300 shadow-lg"
        >
          <img
            src="/Itachi-sharingan.png"
            alt="MovieMania"
            className="w-5 h-5 object-contain"
          />
        </Link>

        {/* Floating Glass Navigation Capsule */}
        <nav
          aria-label="Primary navigation"
          className="bg-[#0b0b10]/80 backdrop-blur-2xl border border-white/[0.1] rounded-full py-3 px-2 flex flex-col items-center gap-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.label}
                to={item.path}
                title={item.label}
                aria-label={item.label}
                className={`group relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? "bg-white text-black shadow-[0_0_24px_rgba(236,72,153,0.45)]"
                    : "text-gray-400 hover:text-white hover:bg-white/[0.1] hover:scale-105"
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
                <span className="pointer-events-none absolute left-14 px-2.5 py-1 rounded-md bg-[#121218]/95 backdrop-blur-md border border-white/10 text-[11px] font-semibold text-white opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 whitespace-nowrap shadow-xl">
                  {item.label}
                </span>
              </Link>
            );
          })}

          <div className="w-5 h-px bg-white/10 my-0.5" />

          <button
            type="button"
            onClick={handleBlurToggleClick}
            title={isBlurEnabled ? "Mature Blur On" : "Mature Blur Off"}
            aria-label="Toggle mature content blur"
            className={`group relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300 cursor-pointer ${
              isBlurEnabled
                ? "text-sky-400 hover:text-sky-300 hover:bg-white/[0.08]"
                : "text-pink-400 hover:text-pink-300 hover:bg-white/[0.08]"
            }`}
          >
            {isBlurEnabled ? <EyeOff size={18} strokeWidth={2} /> : <Eye size={18} strokeWidth={2} />}
            <span className="pointer-events-none absolute left-14 px-2.5 py-1 rounded-md bg-[#121218]/95 backdrop-blur-md border border-white/10 text-[11px] font-semibold text-white opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 whitespace-nowrap shadow-xl">
              {isBlurEnabled ? "18+ Blur On" : "18+ Blur Off"}
            </span>
          </button>
        </nav>

        {/* Bottom Account Avatar */}
        <div className="flex flex-col items-center">
          {currentUser ? (
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-pink-600 to-purple-600 text-white font-bold text-sm uppercase border border-white/20 hover:scale-105 transition-all cursor-pointer shadow-lg"
              title="Profile"
              aria-label="Profile"
            >
              {currentUser.email.charAt(0)}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="bg-white/[0.08] hover:bg-white text-white hover:text-black border border-white/[0.15] w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all hover:scale-105 shadow-lg cursor-pointer"
              title="Sign In"
              aria-label="Sign In"
            >
              <User size={17} />
            </button>
          )}
        </div>
      </aside>

      {showAgePrompt && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
            onClick={() => setShowAgePrompt(false)}
          />
          <div className="relative bg-[#111116] border border-white/10 rounded-2xl p-6 md:p-8 max-w-sm w-full shadow-[0_20px_50px_rgba(0,0,0,0.7)] animate-fade-in-up text-center">
            <div className="w-14 h-14 bg-red-500/10 text-red-500 flex items-center justify-center rounded-full mx-auto mb-5 border border-red-500/20">
              <Eye size={26} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2 tracking-wide">Age Verification</h3>
            <p className="text-gray-400 text-[13px] md:text-sm mb-7 leading-relaxed">
              This content may contain mature themes. Are you 18 years of age or older?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowAgePrompt(false)}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white py-3 rounded-xl text-sm font-semibold transition-colors border border-white/10 cursor-pointer"
              >
                No, Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirmAge}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl text-sm font-semibold transition-colors shadow-lg shadow-red-600/20 cursor-pointer"
              >
                Yes, I am 18+
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
TopNavBar.displayName = "TopNavBar";

// ─── LOADERS ──────────────────────────────────────────────────────────────────
export const RowLoader = () => (
  <div className="col-span-full py-16 flex flex-col items-center justify-center text-white/40">
    <Loader2 size={26} className="animate-spin text-pink-500 mb-3" strokeWidth={2} />
    <span className="text-[13px] font-medium tracking-wide">Loading</span>
  </div>
);

export const NoResultsFound = ({ query }) => (
  <div className="col-span-full py-20 flex flex-col items-center justify-center text-white/90 mx-4">
    <Search size={40} className="mb-4 text-white/20" strokeWidth={1.5} />
    <h3 className="text-lg font-semibold mb-1.5 tracking-tight">No results for "{query}"</h3>
    <p className="text-[13px] text-center max-w-xs text-gray-500">
      Try a different spelling or a related title.
    </p>
  </div>
);

// ─── AWWWARDS SPLIT-LINE PRELOADER ────────────────────────────────────────────
export const Preloader = ({ isLoaded, skipOnWarmStart = false }) => {
  const [hidden, setHidden] = useState(skipOnWarmStart);
  const [splitOpen, setSplitOpen] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const pctRef = useRef(null);
  const barRef = useRef(null);
  const statusRef = useRef(null);

  useEffect(() => {
    if (hidden) return;
    targetRef.current = isLoaded ? 100 : 18;
    if (isLoaded) return;

    const interval = setInterval(() => {
      targetRef.current = Math.min(
        92,
        targetRef.current + (targetRef.current < 68 ? 14 : 4)
      );
    }, 180);

    return () => clearInterval(interval);
  }, [isLoaded, hidden]);

  useEffect(() => {
    if (hidden) return;
    let rafId;
    const step = () => {
      const target = targetRef.current;
      const current = currentRef.current;
      const diff = target - current;
      const next =
        Math.abs(diff) < 0.35 ? target : current + diff * (isLoaded ? 0.24 : 0.12);

      currentRef.current = next;
      const pct = Math.min(100, Math.round(next));
      const scale = Math.min(1, next / 100);

      if (pctRef.current) {
        pctRef.current.textContent = String(pct).padStart(2, "0");
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${scale})`;
      }
      if (statusRef.current) {
        statusRef.current.textContent = pct >= 100 ? "Ready" : "Loading Experience";
      }

      if (isLoaded && next >= 99.6) {
        currentRef.current = 100;
        if (pctRef.current) pctRef.current.textContent = "100";
        if (barRef.current) barRef.current.style.transform = "scaleX(1)";
        if (statusRef.current) statusRef.current.textContent = "Ready";
        setIsComplete(true);
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isLoaded, hidden]);

  useEffect(() => {
    if (!isComplete || hidden) return;

    const splitTimer = setTimeout(() => setSplitOpen(true), 120);
    const hideTimer = setTimeout(() => setHidden(true), 840);
    return () => {
      clearTimeout(splitTimer);
      clearTimeout(hideTimer);
    };
  }, [isComplete, hidden]);

  if (hidden) return null;

  return (
    <div
      aria-hidden={splitOpen}
      className={`fixed inset-0 z-[9000] overflow-hidden ${
        splitOpen ? "pointer-events-none" : ""
      }`}
    >
      {/* Top Split Curtain */}
      <div
        className={`absolute top-0 inset-x-0 h-1/2 bg-[#050507] flex flex-col justify-end pb-6 px-6 sm:px-10 md:px-14 transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform ${
          splitOpen ? "-translate-y-full" : "translate-y-0"
        }`}
      >
        <div
          className="absolute left-1/2 -bottom-24 -translate-x-1/2 w-[480px] h-[240px] rounded-full pointer-events-none blur-[120px] opacity-30"
          style={{
            background:
              "radial-gradient(circle, rgba(236,72,153,0.5), rgba(168,85,247,0.2), transparent 70%)",
          }}
        />

        <div className="relative z-10 max-w-[1440px] w-full mx-auto flex items-end justify-between gap-4">
          <div className="overflow-hidden">
            <div
              className={`flex items-baseline gap-0.5 select-none transition-all duration-500 ${
                splitOpen ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100"
              }`}
            >
              <span
                className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Movie
              </span>
              <span
                className="text-3xl sm:text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500 tracking-tight"
                style={{ fontFamily: "'Cooljazz', sans-serif" }}
              >
                Mania
              </span>
            </div>
          </div>

          <span
            className={`font-mono text-[10px] sm:text-[11px] tracking-[0.28em] text-gray-500 uppercase pb-1.5 transition-opacity duration-300 ${
              splitOpen ? "opacity-0" : "opacity-100"
            }`}
          >
            Anime Archive • 2026
          </span>
        </div>
      </div>

      {/* Bottom Split Curtain */}
      <div
        className={`absolute bottom-0 inset-x-0 h-1/2 bg-[#050507] flex flex-col justify-start pt-6 px-6 sm:px-10 md:px-14 transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform ${
          splitOpen ? "translate-y-full" : "translate-y-0"
        }`}
      >
        <div className="relative z-10 max-w-[1440px] w-full mx-auto flex items-start justify-between gap-4">
          <div
            className={`flex items-center gap-2.5 font-mono text-[10px] sm:text-[11px] tracking-[0.26em] text-gray-400 uppercase pt-1 transition-opacity duration-300 ${
              splitOpen ? "opacity-0" : "opacity-100"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" />
            <span ref={statusRef}>Loading Experience</span>
          </div>

          <div
            className={`flex items-baseline gap-1 select-none tabular-nums transition-all duration-500 ${
              splitOpen ? "-translate-y-4 opacity-0" : "translate-y-0 opacity-100"
            }`}
          >
            <span
              ref={pctRef}
              className="text-4xl sm:text-6xl md:text-7xl font-extrabold text-white leading-none tracking-tighter"
              style={{ fontFamily: "var(--font-display)" }}
            >
              00
            </span>
            <span className="font-mono text-sm sm:text-base font-semibold text-pink-500">
              %
            </span>
          </div>
        </div>
      </div>

      {/* Center Razor-Sharp Awwwards Line */}
      <div
        className={`absolute top-1/2 left-0 right-0 -translate-y-1/2 z-20 h-[1px] bg-white/[0.08] transition-opacity duration-300 ${
          splitOpen ? "opacity-0" : "opacity-100"
        }`}
      >
        <div
          ref={barRef}
          className="relative h-full w-full origin-left bg-gradient-to-r from-pink-500 via-purple-400 to-cyan-400 shadow-[0_0_16px_rgba(236,72,153,0.9)] will-change-transform"
          style={{ transform: "scaleX(0)" }}
        >
          <span className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_14px_3px_rgba(236,72,153,0.95)]" />
        </div>
      </div>
    </div>
  );
};

// ─── SCROLL TO TOP BUTTON ─────────────────────────────────────────────────────
export const ScrollToTopButton = () => {
  const [isVisible, setIsVisible] = useState(false);
  const { scrollToTop } = useSmoothScroll();

  useEffect(() => {
    const onScroll = () => setIsVisible(window.scrollY > 500);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={scrollToTop}
      className={`fixed flex items-center justify-center bottom-24 lg:bottom-8 right-5 z-[80] p-3 rounded-full bg-black/65 border border-white/20 backdrop-blur-xl text-white shadow-[0_12px_30px_-6px_rgba(236,72,153,0.5)] transition-all duration-300 hover:bg-pink-600 hover:border-pink-400 hover:scale-105 active:scale-95 cursor-pointer ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"
      }`}
      aria-label="Scroll to top"
    >
      <ChevronUp size={20} strokeWidth={2.5} />
    </button>
  );
};

// ─── EDITORIAL MOVIE ROW ──────────────────────────────────────────────────────
export const MovieRow = React.memo(({
  title,
  indexLabel,
  movies,
  isLoading,
  onRemoveItem,
  isBlurEnabled,
  isInMyList,
  toggleMyList,
}) => {
  const isHistoryRow = title === "Your Recent History";
  const isCuratedRow = title === "Hand-Picked for You";
  const isTrendingRow = title.includes("Trending");
  const isAdultRow = title.includes("18+");
  const shouldShowContent = !isLoading && movies && movies.length > 0;

  const rowRef = useRef(null);
  const trackRef = useRef(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Smooth, reliable intersection reveal (never gets stuck at opacity 0)
  useEffect(() => {
    const el = rowRef.current;
    if (!el || isRevealed) return;

    if (typeof IntersectionObserver === "undefined") {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120px 0px", threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isRevealed, shouldShowContent, isLoading]);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 12);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    updateScrollState();
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollState)
        : null;
    ro?.observe(el);

    return () => ro?.disconnect();
  }, [updateScrollState, movies?.length, isLoading]);

  const scrollTrack = useCallback((direction) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(el.clientWidth * 0.78, 320);
    el.scrollBy({
      left: direction === "right" ? distance : -distance,
      behavior: "smooth",
    });
  }, []);

  if (!shouldShowContent && !isLoading) return null;

  let cardWidthClass = "w-[122px] sm:w-[148px] md:w-[172px] lg:w-[200px]";
  if (isTrendingRow) cardWidthClass = "w-[180px] md:w-[210px]";
  if (isHistoryRow) cardWidthClass = "w-[155px] md:w-[185px]";

  const viewKey = isCuratedRow
    ? "curated"
    : isTrendingRow
    ? "trending"
    : title.includes("Top Rated")
    ? "topRated"
    : title.includes("Series")
    ? "tv"
    : title.includes("Romance")
    ? "romance"
    : title.includes("Movies")
    ? "animeMovies"
    : title.includes("Action")
    ? "actionMovies"
    : title.includes("18+")
    ? "matureAnime"
    : null;

  return (
    <section
      ref={rowRef}
      className={`group/row mb-6 md:mb-10 relative mt-3 md:mt-6 z-10 w-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      } ${
        isAdultRow
          ? "border-l-2 border-red-500/70 bg-gradient-to-r from-red-500/[0.04] to-transparent py-4 rounded-r-2xl"
          : ""
      }`}
    >
      <div className="px-4 md:px-8 max-w-[1440px] mx-auto w-full relative">
        <div className="mb-3 md:mb-5 px-1 flex items-end justify-between border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-3">
            {indexLabel && (
              <span className="font-mono text-[11px] text-pink-400/80 tracking-widest">
                {indexLabel}
              </span>
            )}
            {isAdultRow && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
            )}
            {isCuratedRow && <Star size={14} className="text-pink-400" fill="currentColor" />}
            <h2
              className={`tracking-tight transition-colors ${
                isAdultRow
                  ? "text-red-400 uppercase tracking-widest text-base sm:text-lg font-medium drop-shadow-[0_0_15px_rgba(239,68,68,0.35)]"
                  : "text-white text-lg sm:text-xl md:text-2xl font-bold tracking-tight"
              }`}
              style={{
                fontFamily: isAdultRow ? "'Righteous', sans-serif" : "var(--font-display)",
              }}
            >
              {title}
            </h2>
          </div>

          {viewKey && !isHistoryRow && (
            <Link
              to={`/?view=${viewKey}`}
              className="group/link flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-gray-300 hover:text-white transition-all"
            >
              <span className="hidden sm:inline">Explore</span>
              <ArrowRight
                size={13}
                className="transition-transform duration-300 group-hover/link:translate-x-0.5"
              />
            </Link>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => scrollTrack("left")}
            aria-label={`Scroll ${title} left`}
            className={`hidden md:flex absolute -left-2 top-[40%] -translate-y-1/2 z-30 w-10 h-10 items-center justify-center rounded-full bg-black/80 hover:bg-pink-600 text-white border border-white/15 backdrop-blur-md transition-all duration-300 shadow-xl hover:scale-105 cursor-pointer ${
              canScrollLeft
                ? "opacity-0 group-hover/row:opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={() => scrollTrack("right")}
            aria-label={`Scroll ${title} right`}
            className={`hidden md:flex absolute -right-2 top-[40%] -translate-y-1/2 z-30 w-10 h-10 items-center justify-center rounded-full bg-black/80 hover:bg-pink-600 text-white border border-white/15 backdrop-blur-md transition-all duration-300 shadow-xl hover:scale-105 cursor-pointer ${
              canScrollRight
                ? "opacity-0 group-hover/row:opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
          >
            <ChevronRight size={18} />
          </button>

          <div
            ref={trackRef}
            onScroll={updateScrollState}
            className="flex gap-1 md:gap-2 pt-2 pb-4 overflow-x-auto scrollbar-hide snap-x snap-proximity row-edge-fade px-1 scroll-smooth"
          >
            {shouldShowContent &&
              movies.map((movie, index) => (
                <div key={`${movie.id}-${index}`} className={`${cardWidthClass} flex-shrink-0 snap-start`}>
                  {isTrendingRow ? (
                    <TrendingMovieCard movie={movie} index={index} />
                  ) : isHistoryRow ? (
                    <HistoryRowCard
                      movie={movie}
                      onRemove={onRemoveItem}
                      isBlurEnabled={isBlurEnabled}
                    />
                  ) : (
                    <MovieCard
                      movie={movie}
                      isBlurEnabled={isBlurEnabled}
                      isCurated={isCuratedRow}
                      isInMyList={isInMyList}
                      toggleMyList={toggleMyList}
                    />
                  )}
                </div>
              ))}

            {isLoading &&
              Array(8)
                .fill(0)
                .map((_, index) => (
                  <div key={`skel-${index}`} className={`${cardWidthClass} flex-shrink-0 snap-start`}>
                    <MovieCardSkeleton />
                  </div>
                ))}
          </div>
        </div>
      </div>
    </section>
  );
});
MovieRow.displayName = "MovieRow";

// ─── MOBILE MENU ──────────────────────────────────────────────────────────────
export const MenuLink = ({ to, label, onClick, small, icon }) => (
  <Link
    to={to}
    onClick={onClick}
    className={`group flex items-center gap-3.5 px-3 py-2.5 rounded-xl transition-all hover:bg-white/[0.06] ${
      small
        ? "text-[13px] font-medium text-white/80 hover:text-white"
        : "text-[15px] font-medium text-white"
    }`}
  >
    <span className="text-gray-500 group-hover:text-pink-400 transition-colors">{icon}</span>
    <span className="flex-1">{label}</span>
    <ChevronRight
      size={14}
      className="opacity-0 group-hover:opacity-100 text-gray-600 transition-all -translate-x-1 group-hover:translate-x-0"
    />
  </Link>
);

export const MobileMenu = ({ isOpen, setIsOpen }) => {
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <div
      className={`fixed inset-0 z-[100] transition-all duration-300 ${
        isOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
      }`}
    >
      <div
        className="absolute inset-0 bg-black/70 transition-opacity duration-300"
        onClick={() => setIsOpen(false)}
      />
      <div
        className={`absolute bottom-0 left-0 w-full bg-[#0a0a0b] border-t border-white/[0.07] rounded-t-[24px] transform transition-transform duration-300 ease-out ${
          isOpen ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="flex flex-col max-h-[85vh]">
          <div className="w-full flex justify-center pt-4 pb-2">
            <div className="w-9 h-1 rounded-full bg-white/15" />
          </div>
          <div className="text-center pb-4 pt-2">
            <span className="text-[15px] font-semibold text-white/90 tracking-tight">Menu</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── SEARCH DROPDOWN ──────────────────────────────────────────────────────────
export const SearchDropdown = ({ results, onSelect, onClear }) => {
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!results.length) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        onClear();
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, [results.length, onClear]);

  if (!results.length) return null;

  return (
    <div
      ref={dropdownRef}
      className="absolute top-full left-0 w-[300px] mt-1.5 p-1.5 bg-[#0d0d0e] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] border border-white/[0.08] animate-fade-in z-[60]"
    >
      <div className="flex flex-col max-h-[55vh] overflow-y-auto mm-scrollbar">
        {results.map((movie) => {
          const type = movie.media_type || (movie.title ? "movie" : "tv");
          const title = movie.title || movie.name;
          const slug = createSlug(title);
          const year = (movie.release_date || movie.first_air_date || "").split("-")[0];

          return (
            <Link
              key={`${movie.id}-dropdown`}
              to={`/movie/${movie.id}/${slug}?type=${type}`}
              onClick={onSelect}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/[0.06] transition-colors"
            >
              <img
                src={
                  movie.poster_path
                    ? `https://image.tmdb.org/t/p/w92${movie.poster_path}`
                    : "/No-Poster.png"
                }
                className="w-10 h-14 object-cover rounded-md flex-shrink-0 bg-white/5"
                alt=""
                loading="lazy"
                decoding="async"
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white text-[13px] truncate tracking-tight">
                  {title}
                </p>
                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-500">
                  <span>{year || "N/A"}</span>
                  {movie.vote_average > 0 && (
                    <span className="flex items-center gap-1 text-gray-400">
                      <Star size={9} fill="currentColor" />
                      {movie.vote_average.toFixed(1)}
                    </span>
                  )}
                  <span className="capitalize text-gray-600">{type}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
