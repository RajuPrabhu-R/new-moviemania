import React, { useEffect, useState, useMemo, useRef } from "react";
import { Helmet } from "react-helmet-async";
import {
  Play,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Search,
  Star,
  Loader2,
  Tag,
  Bookmark,
  Check,
  Eye,
  EyeOff,
  Share2,
  Clock,
  Calendar,
  Sparkles,
  ShieldAlert,
  Tv,
  Film,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import RelatedContent from "./RelatedContent";
import gsap from "gsap";
import { useUserData } from "../UserDataContext";
import { API_KEY, BASE_URL } from "../api/tmdb";
import { createSlug } from "../utils/helpers";

const SHOWS_REQUIRING_EPISODE_MERGE = [17572, 17463, 1877];

const GenrePill = ({ genre, mediaType, onNavigate }) => {
  const handleClick = () => {
    const media = mediaType === "movie" ? "movie" : mediaType === "tv" ? "tv" : "all";
    onNavigate(`/?genre=${genre.id}&genreName=${encodeURIComponent(genre.name)}&media=${media}`);
  };

  return (
    <button
      onClick={handleClick}
      className="group flex items-center gap-1.5 px-3 py-1.5 bg-white/[0.05] hover:bg-pink-500/20 rounded-full text-[11px] font-semibold text-gray-300 hover:text-pink-300 border border-white/[0.08] hover:border-pink-500/40 transition-all duration-200 active:scale-95 backdrop-blur-md cursor-pointer"
    >
      <Tag size={10} className="text-pink-400/80 group-hover:text-pink-300 transition-colors flex-shrink-0" />
      {genre.name}
    </button>
  );
};

const MovieDetails = ({ movie, isBlurEnabled, setIsBlurEnabled, onClose }) => {
  const navigate = useNavigate();
  const [cast, setCast] = useState([]);
  const [genres, setGenres] = useState([]);
  const [runtime, setRuntime] = useState(null);
  const [seasons, setSeasons] = useState([]);
  const [episodes, setEpisodes] = useState([]);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [logoPath, setLogoPath] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [trailer, setTrailer] = useState(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [animateIn, setAnimateIn] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showAgePrompt, setShowAgePrompt] = useState(false);
  const [pendingPlay, setPendingPlay] = useState(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const posterRef = useRef(null);
  const contentRef = useRef(null);
  const scrollContainerRef = useRef(null);

  const { addToHistory, toggleMyList, isInMyList } = useUserData();

  const isTV = movie?.media_type === "tv" || !!movie?.first_air_date;
  const mediaType = isTV ? "tv" : "movie";
  const isSaved = movie ? isInMyList(movie.id, mediaType) : false;

  useEffect(() => {
    const t = requestAnimationFrame(() => setAnimateIn(true));
    return () => cancelAnimationFrame(t);
  }, []);

  useEffect(() => {
    if (!animateIn) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".backdrop-bg",
        { opacity: 0, scale: 1.05 },
        { opacity: 0.65, scale: 1, duration: 1.1, ease: "power2.out" }
      );

      if (posterRef.current) {
        gsap.fromTo(
          posterRef.current,
          { y: 20, opacity: 0, scale: 0.96 },
          { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: "power3.out", delay: 0.08, clearProps: "transform" }
        );
      }

      if (contentRef.current) {
        gsap.fromTo(
          contentRef.current.children,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.06,
            ease: "power2.out",
            delay: 0.12,
            clearProps: "all",
          }
        );
      }
    });
    return () => ctx.revert();
  }, [animateIn]);

  const handleSmoothClose = () => {
    setAnimateIn(false);
    setTimeout(() => {
      if (onClose) onClose();
      else navigate(-1);
    }, 250);
  };

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev || "";
    };
  }, []);

  const title = useMemo(() => {
    if (!movie) return "";
    return movie.title || movie.name || movie.original_title || movie.original_name;
  }, [movie]);

  const slug = useMemo(() => createSlug(title), [title]);

  const backdropUrl = movie?.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
    : null;

  const image = movie?.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : "/No-Poster.png";

  const logoUrl = logoPath ? `https://image.tmdb.org/t/p/w500${logoPath}` : null;

  const releaseYear = (movie?.release_date || movie?.first_air_date)?.split("-")[0];
  const endYear = isTV && movie?.last_air_date ? movie.last_air_date.split("-")[0] : "Present";
  const overview = movie?.overview;

  const formattedRuntime = useMemo(() => {
    if (!runtime) return null;
    if (isTV || runtime < 60) return `${runtime}m`;
    const hrs = Math.floor(runtime / 60);
    const mins = runtime % 60;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  }, [runtime, isTV]);

  useEffect(() => {
    if (title) document.title = `${title} - MovieMania`;
    return () => {
      document.title = "MovieMania";
    };
  }, [title]);

  const filteredEpisodes = useMemo(() => {
    if (!searchQuery.trim()) return episodes;
    const q = searchQuery.toLowerCase();
    return episodes.filter(
      (ep) =>
        ep.name.toLowerCase().includes(q) ||
        (ep.combined_episode_number || ep.episode_number).toString().includes(q)
    );
  }, [episodes, searchQuery]);

  useEffect(() => {
    if (!movie) return;

    setTrailer(null);
    setShowTrailer(false);
    setSearchQuery("");
    setLogoPath(null);
    setGenres([]);
    setSelectedSeason(1);
    setIsExpanded(false);

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }

    let cancelled = false;

    const fetchDetails = async () => {
      try {
        const type = movie.media_type || (movie.title ? "movie" : "tv");
        const res = await fetch(
          `${BASE_URL}/${type}/${movie.id}?api_key=${API_KEY}&append_to_response=credits,images,seasons,recommendations,videos`
        );
        const data = await res.json();
        if (cancelled) return;

        setGenres(data.genres || []);
        setCast(data.credits?.cast?.slice(0, 6) || []);
        setRuntime(data.runtime || data.episode_run_time?.[0] || null);
        setSeasons(data.seasons?.filter((s) => s.season_number > 0) || []);
        setRecommendations(
          data.recommendations?.results?.filter((r) => r.poster_path).slice(0, 12) || []
        );

        const officialTrailer =
          data.videos?.results?.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
          data.videos?.results?.find((v) => v.site === "YouTube");
        setTrailer(officialTrailer?.key || null);

        const logos = data.images?.logos || [];
        const englishLogo = logos.find((l) => l.iso_639_1 === "en") || logos[0];
        setLogoPath(englishLogo?.file_path || null);
      } catch (err) {
        if (!cancelled) console.error("Error fetching details:", err);
      }
    };

    fetchDetails();
    return () => {
      cancelled = true;
    };
  }, [movie]);

  useEffect(() => {
    if (!isTV || !movie?.id) return;
    let cancelled = false;

    const fetchEpisodes = async () => {
      setLoadingEpisodes(true);
      try {
        const res = await fetch(
          `${BASE_URL}/tv/${movie.id}/season/${selectedSeason}?api_key=${API_KEY}`
        );
        const data = await res.json();

        if (!cancelled) {
          const rawEpisodes = data.episodes || [];

          if (SHOWS_REQUIRING_EPISODE_MERGE.includes(movie.id)) {
            const combinedEpisodes = [];

            for (let i = 0; i < rawEpisodes.length; i += 2) {
              const ep1 = rawEpisodes[i];
              const ep2 = rawEpisodes[i + 1];

              if (!ep2) {
                ep1.combined_episode_number = Math.floor(i / 2) + 1;
                combinedEpisodes.push(ep1);
                continue;
              }

              combinedEpisodes.push({
                ...ep1,
                id: `${ep1.id}-${ep2.id}`,
                combined_episode_number: Math.floor(i / 2) + 1,
                name: `${ep1.name} / ${ep2.name}`,
                overview: ep1.overview || ep2.overview,
                runtime: (ep1.runtime || 11) + (ep2.runtime || 11),
                segments: [ep1, ep2],
              });
            }
            setEpisodes(combinedEpisodes);
          } else {
            const standardEpisodes = rawEpisodes.map((ep) => ({
              ...ep,
              combined_episode_number: ep.episode_number,
            }));
            setEpisodes(standardEpisodes);
          }
        }
      } catch (err) {
        if (!cancelled) console.error("Error fetching episodes:", err);
      } finally {
        if (!cancelled) setLoadingEpisodes(false);
      }
    };

    fetchEpisodes();
    return () => {
      cancelled = true;
    };
  }, [selectedSeason, movie?.id, isTV]);

  const proceedToPlay = (s = 1, e = 1) => {
    const type = isTV ? "tv" : "movie";

    if (type === "tv") {
      addToHistory({ ...movie, mediaType: type, season: s, episode: e });
    } else {
      addToHistory({ ...movie, mediaType: type });
    }

    const query = isTV ? `?s=${s}&e=${e}` : "";
    navigate(`/watch/${type}/${movie.id}/${slug}${query}`);
  };

  const handlePlayNow = (s = 1, e = 1) => {
    if (movie?.adult && isBlurEnabled) {
      setPendingPlay({ s, e });
      setShowAgePrompt(true);
      return;
    }
    proceedToPlay(s, e);
  };

  const handleSeasonChange = (direction) => {
    const currentIdx = seasons.findIndex((s) => s.season_number === selectedSeason);
    if (direction === "prev" && currentIdx > 0) {
      setSelectedSeason(seasons[currentIdx - 1].season_number);
    } else if (direction === "next" && currentIdx < seasons.length - 1) {
      setSelectedSeason(seasons[currentIdx + 1].season_number);
    }
    setSearchQuery("");
  };

  const shareUrl = `${window.location.origin}/movie/${movie?.id}/${slug}?type=${mediaType}`;
  const shareImage = backdropUrl || image;
  const shareDescription = overview
    ? overview.length > 160
      ? overview.substring(0, 157) + "..."
      : overview
    : `Watch ${title} on MovieMania!`;

  const handleNativeShare = async () => {
    const shareData = {
      title: `${title} | MovieMania`,
      text: `Check out ${title} on MovieMania!`,
      url: shareUrl,
    };

    try {
      if (window.median && window.median.share && window.median.share.sharePage) {
        window.median.share.sharePage({
          url: shareUrl,
          title: shareData.title,
          text: shareData.text,
        });
        return;
      } else if (window.gonative && window.gonative.share && window.gonative.share.sharePage) {
        window.gonative.share.sharePage({ url: shareUrl });
        return;
      }

      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2200);
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  const handleBlurToggleClick = () => {
    if (isBlurEnabled) {
      setPendingPlay(null);
      setShowAgePrompt(true);
    } else {
      setIsBlurEnabled(true);
    }
  };

  const handleConfirmAge = () => {
    if (setIsBlurEnabled) {
      setIsBlurEnabled(false);
    }
    setShowAgePrompt(false);

    if (pendingPlay) {
      const { s, e } = pendingPlay;
      setPendingPlay(null);
      proceedToPlay(s, e);
    }
  };

  const handleCloseAgePrompt = () => {
    setShowAgePrompt(false);
    setPendingPlay(null);
  };

  if (!movie) return null;

  const isBlurred = Boolean(movie?.adult && isBlurEnabled);

  return (
    <>
      <div
        ref={scrollContainerRef}
        data-lenis-prevent
        className={`fixed inset-0 z-[200] w-full h-full bg-[#050507] text-white overflow-y-auto overflow-x-hidden transition-all duration-300 ease-out ${
          animateIn
            ? "translate-y-0 opacity-100"
            : "translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        <Helmet>
          <title>{`${title} | MovieMania`}</title>
          <meta name="description" content={shareDescription} />
          <meta property="og:type" content={isTV ? "video.tv_show" : "video.movie"} />
          <meta property="og:url" content={shareUrl} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={shareDescription} />
          <meta property="og:image" content={shareImage} />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:url" content={shareUrl} />
          <meta name="twitter:title" content={title} />
          <meta name="twitter:description" content={shareDescription} />
          <meta name="twitter:image" content={shareImage} />
        </Helmet>

        <div className="absolute top-0 left-0 right-0 h-[62vh] sm:h-[70vh] lg:h-[82vh] z-0 pointer-events-none overflow-hidden">
          {backdropUrl ? (
            <img
              src={backdropUrl}
              decoding="async"
              className={`backdrop-bg w-full h-full object-cover object-top transition-all duration-700 ${
                isBlurred ? "blur-3xl opacity-40 scale-110" : "opacity-65"
              }`}
              alt=""
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-pink-950/30 via-[#0d0d12] to-[#050507]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/65 to-black/30" />
          <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#050507]/95 via-[#050507]/45 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-[#050507] to-transparent" />
        </div>

        <header className="sticky top-0 left-0 right-0 z-50 flex justify-between items-center px-4 sm:px-8 pt-2 pb-3 lg:py-4 bg-gradient-to-b from-black/75 via-black/40 to-transparent">
          <button
            onClick={handleSmoothClose}
            aria-label="Go back"
            className="group flex items-center gap-2 text-white/90 hover:text-white bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] px-3.5 py-2.5 rounded-full transition-all duration-200 active:scale-95 shadow-lg cursor-pointer"
          >
            <ChevronLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-xs font-semibold tracking-wide pr-1 hidden sm:inline">Back</span>
          </button>

          <div className="flex items-center gap-2.5">
            {movie?.adult && (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-red-500/20 text-red-400 border border-red-500/30 backdrop-blur-md">
                18+
              </span>
            )}
            {setIsBlurEnabled && (
              <button
                onClick={handleBlurToggleClick}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-bold tracking-wide transition-all duration-200 border backdrop-blur-xl active:scale-95 cursor-pointer ${
                  isBlurEnabled
                    ? "bg-white/[0.07] border-white/[0.12] text-gray-300 hover:bg-white/[0.14]"
                    : "bg-pink-500/20 border-pink-500/40 text-pink-300 hover:bg-pink-500/30 shadow-[0_0_20px_rgba(236,72,153,0.2)]"
                }`}
              >
                {isBlurEnabled ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{isBlurEnabled ? "BLUR ON" : "BLUR OFF"}</span>
              </button>
            )}
          </div>
        </header>

        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-4 sm:pt-8 md:pt-14 pb-24">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-7 md:gap-10">
            <div
              ref={posterRef}
              className="w-[175px] sm:w-[210px] md:w-[240px] lg:w-[260px] shrink-0 group"
            >
              <div className="relative w-full aspect-[2/3] rounded-2xl overflow-hidden shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] border border-white/[0.14] bg-white/[0.03]">
                <img
                  src={image}
                  alt={title}
                  decoding="async"
                  className={`w-full h-full object-cover transition-transform duration-700 select-none ${
                    isBlurred ? "blur-2xl scale-110" : "group-hover:scale-[1.03]"
                  }`}
                  loading="lazy"
                />
                <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
              </div>
            </div>

            <div
              ref={contentRef}
              className="w-full flex flex-col items-center md:items-start text-center md:text-left min-w-0"
            >
              {showTrailer && trailer ? (
                <div className="w-full mb-6">
                  <div className="relative w-full max-w-3xl aspect-video rounded-2xl overflow-hidden border border-white/[0.15] bg-black shadow-[0_20px_60px_rgba(0,0,0,0.9)]">
                    <button
                      onClick={() => setShowTrailer(false)}
                      aria-label="Close trailer"
                      className="absolute top-3 right-3 z-20 bg-black/70 hover:bg-pink-600 backdrop-blur-md p-2 rounded-full text-white border border-white/15 transition-all cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                    <iframe
                      src={`https://www.youtube.com/embed/${trailer}?autoplay=1&rel=0&modestbranding=1`}
                      className="w-full h-full"
                      allow="autoplay; encrypted-media"
                      allowFullScreen
                      title={`${title} trailer`}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-pink-500/15 border border-pink-500/25 text-pink-400 text-[10px] font-bold uppercase tracking-widest mb-3">
                    {isTV ? <Tv size={11} /> : <Film size={11} />}
                    <span>{isTV ? "Series" : "Movie"}</span>
                  </div>

                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={title}
                      decoding="async"
                      className="object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)] mb-4 mx-auto md:mx-0"
                      style={{
                        maxHeight: "clamp(70px, 14vw, 135px)",
                        maxWidth: "min(100%, 460px)",
                      }}
                    />
                  ) : (
                    <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-extrabold text-white tracking-tight leading-[1.1] mb-4 drop-shadow-sm">
                      {title}
                    </h1>
                  )}

                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-2.5 text-xs font-semibold text-gray-300 mb-4">
                    {movie.vote_average > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/25 text-amber-300 font-bold">
                        <Star size={12} fill="currentColor" />
                        {movie.vote_average.toFixed(1)}
                      </span>
                    )}

                    {releaseYear && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.08] text-gray-200">
                        <Calendar size={12} className="text-gray-400" />
                        {releaseYear}
                        {isTV && ` – ${endYear}`}
                      </span>
                    )}

                    {formattedRuntime && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.08] text-gray-200">
                        <Clock size={12} className="text-gray-400" />
                        {formattedRuntime}
                      </span>
                    )}

                    {isTV && seasons.length > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.08] text-gray-200">
                        {seasons.length} {seasons.length === 1 ? "Season" : "Seasons"}
                      </span>
                    )}

                    <span className="px-2 py-0.5 rounded bg-white/[0.08] border border-white/[0.12] text-[10px] font-extrabold tracking-wider text-gray-300">
                      HD
                    </span>
                  </div>

                  {genres.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-6">
                      {genres.map((genre) => (
                        <GenrePill
                          key={genre.id}
                          genre={genre}
                          mediaType={mediaType}
                          onNavigate={navigate}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className="w-full max-w-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-1">
                <button
                  onClick={() => handlePlayNow(1, 1)}
                  className="flex-1 sm:flex-initial sm:min-w-[180px] bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white px-7 py-3.5 rounded-xl flex items-center justify-center gap-2.5 font-bold text-sm tracking-wide shadow-[0_10px_30px_-5px_rgba(236,72,153,0.5)] hover:shadow-[0_14px_35px_-5px_rgba(236,72,153,0.65)] transition-all duration-200 active:scale-[0.98] cursor-pointer"
                >
                  <Play size={18} fill="white" />
                  <span>{isTV ? "Watch S1 • E1" : "Play Now"}</span>
                </button>

                <div className="grid grid-cols-3 sm:flex items-center gap-2.5">
                  {trailer && (
                    <button
                      onClick={() => setShowTrailer((prev) => !prev)}
                      className={`px-4 py-3.5 rounded-xl flex items-center justify-center gap-2 font-semibold text-xs sm:text-[13px] border backdrop-blur-xl transition-all duration-200 active:scale-95 cursor-pointer ${
                        showTrailer
                          ? "bg-pink-500/20 border-pink-500/40 text-pink-300"
                          : "bg-white/[0.07] hover:bg-white/[0.13] border-white/[0.1] text-white"
                      }`}
                    >
                      <Clapperboard size={16} />
                      <span>{showTrailer ? "Close" : "Trailer"}</span>
                    </button>
                  )}

                  {toggleMyList && (
                    <button
                      onClick={() => toggleMyList({ ...movie, mediaType })}
                      className={`px-4 py-3.5 rounded-xl flex items-center justify-center gap-2 font-semibold text-xs sm:text-[13px] border backdrop-blur-xl transition-all duration-200 active:scale-95 cursor-pointer ${
                        isSaved
                          ? "bg-pink-500/20 text-pink-300 border-pink-500/40 hover:bg-pink-500/30"
                          : "bg-white/[0.07] hover:bg-white/[0.13] text-white border-white/[0.1]"
                      }`}
                    >
                      {isSaved ? <Check size={16} strokeWidth={2.5} /> : <Bookmark size={16} />}
                      <span>{isSaved ? "In List" : "My List"}</span>
                    </button>
                  )}

                  <button
                    onClick={handleNativeShare}
                    className="px-4 py-3.5 rounded-xl flex items-center justify-center gap-2 font-semibold text-xs sm:text-[13px] bg-white/[0.07] hover:bg-white/[0.13] text-white border border-white/[0.1] backdrop-blur-xl transition-all duration-200 active:scale-95 cursor-pointer"
                  >
                    {copiedShare ? (
                      <>
                        <Check size={16} className="text-emerald-400" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 size={16} />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <section className="mt-10 md:mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white/[0.025] border border-white/[0.07] rounded-2xl p-5 sm:p-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                <Sparkles size={13} className="text-pink-400" />
                Storyline
              </h2>
              <p className="text-gray-200/90 text-sm sm:text-[15px] leading-relaxed">
                {overview && overview.length > 240 ? (
                  <>
                    {isExpanded ? overview : `${overview.substring(0, 240)}...`}
                    <button
                      onClick={() => setIsExpanded(!isExpanded)}
                      className="text-pink-400 hover:text-pink-300 font-semibold ml-2 inline-flex focus:outline-none transition-colors cursor-pointer"
                    >
                      {isExpanded ? "Show less" : "Read more"}
                    </button>
                  </>
                ) : (
                  overview || "No storyline overview available for this title."
                )}
              </p>
            </div>

            <div className="bg-white/[0.025] border border-white/[0.07] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                  Top Cast
                </h2>
                {cast.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {cast.map((person) => (
                      <span
                        key={person.id}
                        className="px-3 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-xl text-xs font-medium text-gray-300 border border-white/[0.07] transition-colors"
                      >
                        {person.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">Cast information unavailable.</p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-gray-400">
                <span>Original Language</span>
                <span className="uppercase font-bold text-gray-200 bg-white/[0.06] px-2.5 py-1 rounded-md">
                  {movie.original_language || "EN"}
                </span>
              </div>
            </div>
          </section>

          {isTV && (
            <section className="mt-10 md:mt-12 bg-white/[0.02] p-4 sm:p-6 md:p-8 rounded-3xl border border-white/[0.05]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-6 rounded-full bg-gradient-to-b from-pink-500 to-rose-600" />
                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Episodes
                  </h2>
                  {!loadingEpisodes && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/[0.07] text-gray-300 border border-white/[0.08]">
                      {filteredEpisodes.length}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <button
                    onClick={() => handleSeasonChange("prev")}
                    disabled={seasons.findIndex((s) => s.season_number === selectedSeason) === 0}
                    aria-label="Previous Season"
                    className="p-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white transition-all disabled:opacity-30 disabled:pointer-events-none active:scale-95 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <div className="relative flex-1 sm:flex-initial">
                    <select
                      value={selectedSeason}
                      onChange={(e) => {
                        setSelectedSeason(Number(e.target.value));
                        setSearchQuery("");
                      }}
                      className="w-full sm:w-auto appearance-none bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.14] rounded-xl pl-4 pr-10 py-2.5 text-white font-bold text-xs sm:text-sm outline-none cursor-pointer transition-colors"
                    >
                      {seasons.map((s) => (
                        <option key={s.id} value={s.season_number} className="bg-[#111115] text-white">
                          Season {s.season_number}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={15}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400"
                    />
                  </div>

                  <button
                    onClick={() => handleSeasonChange("next")}
                    disabled={
                      seasons.findIndex((s) => s.season_number === selectedSeason) ===
                      seasons.length - 1
                    }
                    aria-label="Next Season"
                    className="p-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white transition-all disabled:opacity-30 disabled:pointer-events-none active:scale-95 cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="relative w-full mb-5">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  size={16}
                />
                <input
                  type="text"
                  placeholder="Search by episode title or number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/40 border border-white/[0.09] rounded-xl py-3 pl-11 pr-10 text-white placeholder-gray-500 text-xs sm:text-sm outline-none focus:border-pink-500/50 focus:bg-black/60 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1 cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1.5 mm-scrollbar">
                {loadingEpisodes ? (
                  <div className="flex flex-col items-center justify-center py-14 gap-3">
                    <Loader2 size={30} className="animate-spin text-pink-500" />
                    <span className="text-xs text-gray-400 font-medium">Loading episodes...</span>
                  </div>
                ) : filteredEpisodes.length > 0 ? (
                  filteredEpisodes.map((ep) => {
                    const epNum = ep.combined_episode_number || ep.episode_number;
                    return (
                      <div
                        key={ep.id}
                        onClick={() => handlePlayNow(ep.season_number || selectedSeason, epNum)}
                        className="group flex items-center gap-3.5 sm:gap-5 p-2.5 sm:p-3 bg-white/[0.02] hover:bg-white/[0.07] border border-white/[0.06] hover:border-pink-500/35 rounded-2xl transition-all duration-200 cursor-pointer"
                      >
                        <div className="relative w-32 sm:w-44 md:w-52 aspect-video rounded-xl overflow-hidden shrink-0 bg-black/70 border border-white/[0.08]">
                          <img
                            src={
                              ep.still_path
                                ? `https://image.tmdb.org/t/p/w300${ep.still_path}`
                                : backdropUrl || "/No-Poster.png"
                            }
                            decoding="async"
                            className={`w-full h-full object-cover transition-transform duration-500 ${
                              isBlurred ? "blur-xl scale-110" : "group-hover:scale-105"
                            }`}
                            alt={ep.name}
                            loading="lazy"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-[10px] font-extrabold text-white border border-white/10">
                            E{epNum}
                          </span>
                          <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <div className="w-10 h-10 rounded-full bg-pink-600/90 flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                              <Play size={16} fill="white" className="text-white ml-0.5" />
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 py-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm sm:text-[15px] font-bold text-gray-100 line-clamp-1 group-hover:text-pink-400 transition-colors">
                              {epNum}. {ep.name}
                            </h4>
                            {ep.runtime && (
                              <span className="shrink-0 px-2 py-0.5 rounded-md bg-white/[0.05] text-[10px] sm:text-[11px] font-semibold text-gray-400">
                                {ep.runtime}m
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-gray-500 mt-1">
                            {ep.air_date
                              ? new Date(ep.air_date).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })
                              : "Release date unknown"}
                          </p>

                          {ep.overview && (
                            <p className="hidden sm:line-clamp-2 text-xs text-gray-400 mt-1.5 leading-relaxed">
                              {ep.overview}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12 text-xs sm:text-sm font-medium text-gray-400 bg-white/[0.02] rounded-2xl border border-white/[0.05]">
                    No episodes match &ldquo;{searchQuery}&rdquo;
                  </div>
                )}
              </div>
            </section>
          )}

          {recommendations.length > 0 && (
            <section className="w-full mt-14 pt-10 border-t border-white/[0.07]">
              <div className="flex items-center gap-3 mb-6 pl-1">
                <div className="w-1.5 h-5 rounded-full bg-gradient-to-b from-pink-500 to-rose-600" />
                <h3 className="text-sm sm:text-base font-extrabold text-white uppercase tracking-wider">
                  More Like This
                </h3>
              </div>
              <RelatedContent recommendations={recommendations} />
            </section>
          )}
        </main>
      </div>

      {showAgePrompt && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={handleCloseAgePrompt}
          />
          <div className="relative bg-[#111116] border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-[0_25px_70px_rgba(0,0,0,0.85)] animate-fade-in-up text-center">
            <div className="w-14 h-14 bg-rose-500/15 text-rose-400 flex items-center justify-center rounded-2xl mx-auto mb-5 border border-rose-500/25">
              {pendingPlay ? <Play size={26} className="ml-0.5" /> : <ShieldAlert size={28} />}
            </div>
            <h3 className="text-xl font-bold text-white mb-2 tracking-tight">Age Verification</h3>
            <p className="text-gray-400 text-xs sm:text-sm mb-7 leading-relaxed">
              {pendingPlay
                ? "This title contains 18+ mature content. Are you 18 years or older to continue watching?"
                : "This content may contain mature themes. Are you 18 years of age or older?"}
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleCloseAgePrompt}
                className="flex-1 bg-white/[0.06] hover:bg-white/[0.12] text-gray-200 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors border border-white/[0.1] cursor-pointer"
              >
                No, Go Back
              </button>
              <button
                onClick={handleConfirmAge}
                className="flex-1 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white py-3 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-lg shadow-rose-600/25 cursor-pointer"
              >
                {pendingPlay ? "Yes, Continue" : "Yes, I am 18+"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MovieDetails;
