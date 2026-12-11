import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Play, Info, ChevronLeft, ChevronRight, Star, Search, Pause, Play as PlayIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSwipeable } from "react-swipeable";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HeroBannerSkeleton } from "../HeroAndMovieCardSkeletons/HeroBannerSkeleton.jsx";
import { fetchMediaDetails, prefetchMediaDetails, preloadImage } from "../api/tmdb";
import { createSlug } from "../utils/helpers";

gsap.registerPlugin(ScrollTrigger);

export const HeroBanner = ({ heroMovies, isLoading }) => {
  const navigate = useNavigate();
  const [heroIndex, setHeroIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [logoPath, setLogoPath] = useState(null);
  const [isLogoLoading, setIsLogoLoading] = useState(false);
  const [genres, setGenres] = useState([]);

  const heroSectionRef = useRef(null);
  const parallaxLayerRef = useRef(null);
  const intervalRef = useRef(null);
  const metaCache = useRef({});

  const moviesToDisplay = useMemo(
    () => (heroMovies || []).filter((m) => m?.backdrop_path).slice(0, 10),
    [heroMovies]
  );

  const safeIndex = moviesToDisplay.length > 0 ? heroIndex % moviesToDisplay.length : 0;
  const heroMovie = moviesToDisplay[safeIndex];

  // Scroll-linked subtle vertical parallax on the hero backdrop
  useEffect(() => {
    if (!heroSectionRef.current || !parallaxLayerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(parallaxLayerRef.current, {
        yPercent: 14,
        ease: "none",
        scrollTrigger: {
          trigger: heroSectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }, heroSectionRef);
    return () => ctx.revert();
  }, [moviesToDisplay.length]);

  const extractMeta = (data) => {
    const logos = data?.images?.logos || [];
    const englishLogo = logos.find((l) => l.iso_639_1 === "en") || logos[0];
    return {
      logo: englishLogo?.file_path || null,
      genres: data?.genres || [],
    };
  };

  useEffect(() => {
    if (!heroMovie) return;

    const controller = new AbortController();
    const type = heroMovie.media_type || (heroMovie.title ? "movie" : "tv");
    const cacheKey = `${type}:${heroMovie.id}`;

    const applyMeta = (meta) => {
      if (meta.logo) {
        preloadImage(`https://image.tmdb.org/t/p/w500${meta.logo}`);
      }
      setLogoPath(meta.logo);
      setGenres(meta.genres);
      setIsLogoLoading(false);
    };

    if (metaCache.current[cacheKey]) {
      applyMeta(metaCache.current[cacheKey]);
    } else {
      setIsLogoLoading(true);
      setLogoPath(null);
      setGenres([]);

      fetchMediaDetails(type, heroMovie.id, { signal: controller.signal })
        .then((detailData) => {
          if (controller.signal.aborted || !detailData) return;
          const meta = extractMeta(detailData);
          metaCache.current[cacheKey] = meta;
          applyMeta(meta);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setLogoPath(null);
            setIsLogoLoading(false);
          }
        });
    }

    // Warm next 2 slides (backdrop + metadata + logo) for seamless crossfades
    if (moviesToDisplay.length > 1) {
      [1, 2].forEach((offset) => {
        if (offset >= moviesToDisplay.length) return;
        const upcoming = moviesToDisplay[(safeIndex + offset) % moviesToDisplay.length];
        if (!upcoming) return;
        if (upcoming.backdrop_path) {
          preloadImage(`https://image.tmdb.org/t/p/w1280${upcoming.backdrop_path}`);
        }
        const upcomingType = upcoming.media_type || (upcoming.title ? "movie" : "tv");
        const upcomingKey = `${upcomingType}:${upcoming.id}`;
        if (!metaCache.current[upcomingKey]) {
          fetchMediaDetails(upcomingType, upcoming.id)
            .then((data) => {
              if (!data) return;
              const meta = extractMeta(data);
              metaCache.current[upcomingKey] = meta;
              if (meta.logo) {
                preloadImage(`https://image.tmdb.org/t/p/w500${meta.logo}`);
              }
            })
            .catch(() => {});
        }
      });
    }

    return () => controller.abort();
  }, [heroMovie, safeIndex, moviesToDisplay]);

  const goNext = useCallback(() => {
    if (!moviesToDisplay.length) return;
    setHeroIndex((prev) => (prev + 1) % moviesToDisplay.length);
  }, [moviesToDisplay.length]);

  const goPrev = useCallback(() => {
    if (!moviesToDisplay.length) return;
    setHeroIndex((prev) => (prev - 1 + moviesToDisplay.length) % moviesToDisplay.length);
  }, [moviesToDisplay.length]);

  useEffect(() => {
    if (!moviesToDisplay.length || !isPlaying) return;
    intervalRef.current = setInterval(goNext, 8000);
    return () => clearInterval(intervalRef.current);
  }, [moviesToDisplay.length, isPlaying, goNext]);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      goNext();
      setIsPlaying(false);
    },
    onSwipedRight: () => {
      goPrev();
      setIsPlaying(false);
    },
    trackMouse: false,
    preventScrollOnSwipe: true,
  });

  if (isLoading || !moviesToDisplay.length) return <HeroBannerSkeleton />;
  if (!heroMovie) return null;

  const tmdbType = heroMovie.media_type || (heroMovie.title ? "movie" : "tv");
  const title = heroMovie.title || heroMovie.name;
  const slug = createSlug(title);
  const logoUrl = logoPath ? `https://image.tmdb.org/t/p/w500${logoPath}` : null;
  const isAnime = heroMovie.genre_ids?.includes(16);
  const year = (heroMovie.release_date || heroMovie.first_air_date || "").split("-")[0];
  const rating = heroMovie.vote_average ? heroMovie.vote_average.toFixed(1) : null;

  const displayTags =
    genres.length > 0
      ? genres.slice(0, 3).map((g) => g.name)
      : [isAnime ? "Anime" : tmdbType === "movie" ? "Movie" : "TV Series", year].filter(Boolean);

  const formattedIdx = String(safeIndex + 1).padStart(2, "0");
  const formattedTotal = String(moviesToDisplay.length).padStart(2, "0");

  return (
    <section
      ref={heroSectionRef}
      className="relative w-full h-[580px] sm:h-[640px] md:h-[780px] p-3.5 sm:p-6 lg:pl-28 lg:pr-8 lg:pt-6 lg:pb-6 flex flex-col justify-center items-center"
    >
      <div
        {...swipeHandlers}
        className="relative w-full h-full rounded-2xl md:rounded-[28px] overflow-hidden shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] group border border-white/[0.09] bg-[#08080c]"
      >
        {/* Parallax Backdrop Layer */}
        <div ref={parallaxLayerRef} className="absolute -inset-y-10 inset-x-0 will-change-transform">
          {moviesToDisplay.map((slide, idx) => {
            const isCurrent = idx === safeIndex;
            const isAdjacent =
              idx === (safeIndex + 1) % moviesToDisplay.length ||
              idx === (safeIndex - 1 + moviesToDisplay.length) % moviesToDisplay.length;

            if (!isCurrent && !isAdjacent) return null;

            return (
              <div
                key={slide.id}
                aria-hidden={!isCurrent}
                className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isCurrent ? "opacity-100 z-[1]" : "opacity-0 z-0"
                }`}
              >
                <img
                  src={`https://image.tmdb.org/t/p/w1280${slide.backdrop_path}`}
                  alt={slide.title || slide.name}
                  decoding="async"
                  fetchPriority={isCurrent ? "high" : "auto"}
                  className={`w-full h-full object-cover object-center md:object-top ${
                    isCurrent ? "animate-subtle-zoom" : ""
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Multi-layered editorial vignettes */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/50 to-black/35 z-10 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/85 via-[#050507]/35 to-transparent z-10 pointer-events-none" />

        {/* Top Editorial HUD */}
        <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-5 sm:px-8 md:px-10 pt-5 sm:pt-7">
          <div className="flex items-center gap-2.5">
            {/* <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 backdrop-blur-xl border border-white/[0.12] text-[10px] font-semibold uppercase tracking-[0.2em] text-white/90">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" />
              Featured
            </span> */}
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-xl border border-white/[0.08] font-mono text-[11px] text-gray-300 tabular-nums">
              {formattedIdx} / {formattedTotal}
            </span>
            {rating && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 backdrop-blur-xl border border-amber-400/25 text-amber-300 text-[11px] font-bold">
                <Star size={11} fill="currentColor" />
                {rating}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/search")}
              className="hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-xl border border-white/[0.12] text-xs text-gray-300 hover:text-white transition-all cursor-pointer"
            >
              <Search size={13} />
              <span>Search anime</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-gray-300 border border-white/10">
                ⌘ K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? "Pause slideshow" : "Play slideshow"}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-xl border border-white/[0.12] text-gray-300 hover:text-white transition-all cursor-pointer"
            >
              {isPlaying ? <Pause size={12} /> : <PlayIcon size={12} className="ml-0.5" />}
            </button>
          </div>
        </div>

        {/* Asymmetrical Editorial Content Stage */}
        <div className="absolute bottom-0 inset-x-0 z-20 flex flex-col lg:flex-row lg:items-end justify-between px-5 sm:px-8 md:px-10 pb-8 md:pb-12 gap-6 pointer-events-none">
          <div
            key={safeIndex}
            className="w-full max-w-2xl flex flex-col items-center lg:items-start text-center lg:text-left space-y-3.5 md:space-y-4 pointer-events-auto"
          >
            {/* Title / High-res Logo */}
            <div className="min-h-[76px] md:min-h-[108px] flex items-end justify-center lg:justify-start w-full animate-hero-reveal">
              <div
                className={`w-full flex justify-center lg:justify-start transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isLogoLoading ? "opacity-75 scale-[0.99]" : "opacity-100 scale-100"
                }`}
              >
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={title}
                    decoding="async"
                    className="w-52 sm:w-64 md:w-[360px] max-h-[88px] md:max-h-[120px] object-contain object-center lg:object-left drop-shadow-[0_12px_32px_rgba(0,0,0,0.9)]"
                  />
                ) : (
                  <h1
                    className="text-3xl sm:text-4xl md:text-5xl lg:text-[56px] font-extrabold text-white leading-[1.04] tracking-tight drop-shadow-xl"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {title}
                  </h1>
                )}
              </div>
            </div>

            {/* Genre Tags + Media Type */}
            <div
              className="flex items-center justify-center lg:justify-start flex-wrap gap-2 text-[11px] md:text-xs font-medium text-gray-200 animate-hero-reveal"
              style={{ animationDelay: "70ms" }}
            >
              <span className="px-2.5 py-1 rounded-full bg-pink-500/20 border border-pink-500/35 text-pink-300 font-semibold uppercase tracking-wider text-[10px]">
                {tmdbType === "tv" ? "Series" : "Movie"}
              </span>
              {year && (
                <span className="px-2.5 py-1 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/[0.08] font-mono">
                  {year}
                </span>
              )}
              {displayTags.map((tag, index) => (
                <span
                  key={`${tag}-${index}`}
                  className="px-2.5 py-1 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/[0.08]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Concise Editorial Synopsis */}
            {heroMovie.overview && (
              <p
                className="hidden sm:line-clamp-2 text-xs md:text-[14px] text-gray-300/90 max-w-xl leading-relaxed animate-hero-reveal"
                style={{ animationDelay: "130ms" }}
              >
                {heroMovie.overview}
              </p>
            )}

            {/* Primary & Secondary CTAs */}
            <div
              className="flex items-center justify-center lg:justify-start gap-3 w-full max-w-[360px] pt-1 animate-hero-reveal"
              style={{ animationDelay: "180ms" }}
            >
              <button
                data-cursor="play"
                onMouseEnter={() => prefetchMediaDetails(tmdbType, heroMovie.id)}
                onClick={() => navigate(`/watch/${tmdbType}/${heroMovie.id}/${slug}`)}
                className="group/btn relative overflow-hidden flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-white text-black rounded-full font-bold text-sm hover:bg-neutral-100 transition-all duration-300 shadow-[0_14px_35px_rgba(255,255,255,0.22)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Play size={17} className="fill-black" />
                <span>Watch Now</span>
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-pink-500/20 to-transparent transition-transform duration-700 group-hover/btn:translate-x-full" />
              </button>

              <button
                data-cursor="explore"
                onMouseEnter={() => prefetchMediaDetails(tmdbType, heroMovie.id)}
                onClick={() => navigate(`/movie/${heroMovie.id}/${slug}?type=${tmdbType}`)}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-xl border border-white/[0.16] text-white rounded-full font-semibold text-sm transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Info size={17} />
                <span>Details</span>
              </button>
            </div>
          </div>

          {/* Desktop Editorial Slide Rail & Controls */}
          {moviesToDisplay.length > 1 && (
            <div className="hidden lg:flex flex-col items-end gap-3 pointer-events-auto">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    goPrev();
                    setIsPlaying(false);
                  }}
                  aria-label="Previous slide"
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-black/50 hover:bg-white hover:text-black border border-white/15 text-white backdrop-blur-xl transition-all duration-300 active:scale-95 cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    goNext();
                    setIsPlaying(false);
                  }}
                  aria-label="Next slide"
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-black/50 hover:bg-white hover:text-black border border-white/15 text-white backdrop-blur-xl transition-all duration-300 active:scale-95 cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-xl p-1.5 rounded-full border border-white/[0.1]">
                {moviesToDisplay.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    title={m.title || m.name}
                    aria-label={`Slide ${idx + 1}: ${m.title || m.name}`}
                    onClick={() => {
                      setHeroIndex(idx);
                      setIsPlaying(false);
                    }}
                    className={`h-2 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                      safeIndex === idx
                        ? "w-8 bg-gradient-to-r from-pink-500 to-purple-500 shadow-[0_0_12px_rgba(236,72,153,0.85)]"
                        : "w-2 bg-white/30 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Mobile Dot Indicators */}
        {moviesToDisplay.length > 1 && (
          <div className="lg:hidden absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-30">
            {moviesToDisplay.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => {
                  setHeroIndex(idx);
                  setIsPlaying(false);
                }}
                className={`h-1 rounded-full transition-all duration-300 ${
                  safeIndex === idx ? "w-5 bg-pink-500" : "w-1.5 bg-white/30"
                }`}
              />
            ))}
          </div>
        )}

        {/* Auto-advance hairline progress bar */}
        {isPlaying && moviesToDisplay.length > 1 && (
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-white/10 z-30 pointer-events-none">
            <div
              key={safeIndex}
              className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 animate-hero-progress"
            />
          </div>
        )}
      </div>
    </section>
  );
};
