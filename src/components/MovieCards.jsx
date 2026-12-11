import React, { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Play, X, CheckCircle2, Bookmark, MonitorPlay, Star } from "lucide-react";
import { createSlug } from "../utils/helpers";
import { prefetchMediaDetails } from "../api/tmdb";

const handleCardPointerMove = (e) => {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  el.style.setProperty("--my", `${e.clientY - rect.top}px`);
};

const SmoothPoster = ({ src, alt, className = "" }) => {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={failed ? "/No-Poster.png" : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => {
        setFailed(true);
        setLoaded(true);
      }}
      className={`${className} transition-opacity duration-500 ease-out ${
        loaded ? "opacity-100" : "opacity-0"
      }`}
    />
  );
};

const useHoverPrefetch = (type, id) => {
  const timerRef = useRef(null);

  const onPointerEnter = useCallback(() => {
    if (!id) return;
    timerRef.current = setTimeout(() => {
      prefetchMediaDetails(type, id);
    }, 90);
  }, [type, id]);

  const onPointerLeave = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => onPointerLeave(), [onPointerLeave]);

  return { onPointerEnter, onPointerLeave };
};

export const HistoryRowCard = React.memo(({ movie, onRemove, isBlurEnabled }) => {
  const mediaType =
    movie?.mediaType || movie?.media_type || (movie?.first_air_date ? "tv" : "movie");
  const prefetchHandlers = useHoverPrefetch(mediaType, movie?.id);

  if (!movie) return null;
  const title = movie.title || movie.name;
  const slug = createSlug(title);

  const image = movie.poster_path
    ? `https://image.tmdb.org/t/p/w342${movie.poster_path}`
    : movie.backdrop_path
    ? `https://image.tmdb.org/t/p/w500${movie.backdrop_path}`
    : "/No-Poster.png";

  const season = movie.lastPlayedSeason || 1;
  const episode = movie.lastPlayedEpisode || 1;

  const toPath =
    mediaType === "tv"
      ? `/watch/tv/${movie.id}/${slug}?s=${season}&e=${episode}`
      : `/watch/${mediaType}/${movie.id}/${slug}`;

  const shouldApplyBlur = Boolean(movie.adult && isBlurEnabled);

  return (
    <div
      data-cursor="play"
      onMouseMove={handleCardPointerMove}
      {...prefetchHandlers}
      className="relative group w-full aspect-[2/3] cursor-pointer snap-start"
    >
      <div className="relative w-full h-full rounded-md overflow-hidden bg-[#111115] border border-white/[0.08] group-hover:border-pink-500/45 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-[0_6px_20px_rgba(0,0,0,0.45)] group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_45px_-14px_rgba(236,72,153,0.3)]">
        <Link to={toPath} className="block w-full h-full relative">
          <SmoothPoster
            src={image}
            alt={title}
            className={`w-full h-full object-cover transform-gpu transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] bg-neutral-900 group-hover:scale-[1.06] ${
              shouldApplyBlur ? "blur-xl scale-125 opacity-60" : ""
            }`}
          />

          <div className="absolute inset-0 card-sheen opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08080a] via-black/25 to-transparent opacity-90" />

          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
            <div className="bg-white/95 p-3 rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.55)] transform scale-75 group-hover:scale-100 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
              <Play size={18} fill="black" className="text-black ml-0.5" />
            </div>
          </div>

          <div className="absolute bottom-0 left-0 w-full p-3 pb-3.5 z-20">
            <h4 className="text-[13px] md:text-[14px] font-semibold text-white/95 truncate tracking-tight">
              {title}
            </h4>
            {mediaType === "tv" && (
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="flex items-center gap-1 bg-white/10 backdrop-blur-md px-2 py-0.5 rounded-md text-[10px] font-semibold text-gray-200 border border-white/10 font-mono">
                  <MonitorPlay size={10} className="text-pink-400" />
                  S{season} • E{episode}
                </span>
              </div>
            )}
          </div>
        </Link>
      </div>

      {onRemove && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove(movie.id, mediaType);
          }}
          className="absolute top-2.5 right-2.5 p-1.5 bg-black/75 backdrop-blur-md text-gray-300 hover:text-white hover:bg-red-600 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-200 z-30 hover:scale-110 cursor-pointer"
          title="Remove from history"
          aria-label="Remove from history"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
});
HistoryRowCard.displayName = "HistoryRowCard";

export const MovieCard = React.memo(({
  movie,
  onRemove,
  isBlurEnabled,
  isCurated,
  isInMyList,
  toggleMyList,
}) => {
  const type = movie?.mediaType || movie?.media_type || (movie?.title ? "movie" : "tv");
  const prefetchHandlers = useHoverPrefetch(type, movie?.id);

  if (!movie) return null;

  const title = movie.title || movie.name;
  const posterSrc = movie.poster_path
    ? `https://image.tmdb.org/t/p/w342${movie.poster_path}`
    : "/No-Poster.png";
  const slug = createSlug(title);
  const isAdultContent = Boolean(movie.adult);
  const shouldApplyBlur = isAdultContent && isBlurEnabled;
  const isSaved = isInMyList ? isInMyList(movie.id, type) : false;
  const year = (movie.release_date || movie.first_air_date || "").split("-")[0];
  const rating = movie.vote_average > 0 ? movie.vote_average.toFixed(1) : null;

  const seasonText = movie.season != null ? `Season ${movie.season}` : movie.seasonText;
  const episodeText = movie.episodeRange != null ? `EP ${movie.episodeRange}` : movie.episodeText;

  return (
    <div
      data-cursor="view"
      onMouseMove={handleCardPointerMove}
      {...prefetchHandlers}
      className="group w-full flex flex-col gap-2.5 snap-start"
    >
      <div className="relative w-full aspect-[2/3]">
        <Link
          to={`/movie/${movie.id}/${slug}?type=${type}`}
          className="block w-full h-full rounded-md overflow-hidden bg-[#111115] border border-white/[0.07] group-hover:border-white/[0.22] shadow-[0_6px_18px_rgba(0,0,0,0.45)] group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_42px_-14px_rgba(0,0,0,0.9)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          <SmoothPoster
            src={posterSrc}
            alt={title}
            className={`w-full h-full object-cover transform-gpu transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] bg-neutral-900 group-hover:scale-[1.07] ${
              shouldApplyBlur ? "blur-md scale-110 opacity-60" : ""
            }`}
          />

          {/* Pointer-follow specular highlight */}
          <div className="absolute inset-0 card-sheen opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-40 group-hover:opacity-95 transition-opacity duration-300" />
          <div className="absolute inset-0 ring-1 ring-inset ring-white/5 rounded-2xl pointer-events-none" />

          {seasonText && (
            <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none">
              <span className="bg-black/65 backdrop-blur-md text-gray-200 px-2 py-0.5 text-[10px] font-medium rounded-md tracking-wide border border-white/10">
                {seasonText}
              </span>
            </div>
          )}

          {episodeText && (
            <div className="absolute bottom-2.5 left-2.5 z-20 pointer-events-none">
              <span className="bg-black/65 backdrop-blur-md text-gray-200 px-2 py-0.5 text-[10px] font-medium rounded-md tracking-wide border border-white/10">
                {episodeText}
              </span>
            </div>
          )}

          {/* Hover micro-metadata footer inside poster */}
          {!episodeText && (rating || year) && (
            <div className="absolute bottom-2.5 inset-x-2.5 z-20 flex items-center justify-between opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 pointer-events-none">
              {rating ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-bold text-amber-300">
                  <Star size={9} fill="currentColor" />
                  {rating}
                </span>
              ) : (
                <span />
              )}
              {year && (
                <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md border border-white/10 font-mono text-[10px] text-gray-300">
                  {year}
                </span>
              )}
            </div>
          )}

          <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 items-end z-20 pointer-events-none transition-opacity duration-200 group-hover:opacity-0">
            {isCurated && (
              <div className="bg-white text-black p-1 rounded-full shadow-sm">
                <CheckCircle2 size={12} />
              </div>
            )}
            {isAdultContent && (
              <div className="bg-red-600 px-1.5 py-0.5 rounded shadow-sm">
                <span className="text-[9px] font-black text-white tracking-widest">18+</span>
              </div>
            )}
          </div>
        </Link>

        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {onRemove && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleMyList?.(movie);
                onRemove(movie.id, type);
              }}
              className="p-1.5 rounded-full bg-black/75 backdrop-blur-md text-gray-300 hover:text-white hover:bg-red-600 transition-colors shadow-sm hover:scale-110 cursor-pointer"
              title="Remove"
              aria-label="Remove"
            >
              <X size={14} />
            </button>
          )}
          {toggleMyList && !onRemove && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleMyList(movie);
              }}
              className={`p-1.5 rounded-full transition-all shadow-sm hover:scale-110 cursor-pointer ${
                isSaved
                  ? "bg-pink-600 text-white"
                  : "bg-black/75 backdrop-blur-md text-gray-300 hover:text-white hover:bg-white/20"
              }`}
              title={isSaved ? "Remove from My List" : "Add to My List"}
              aria-label={isSaved ? "Remove from My List" : "Add to My List"}
            >
              <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} />
            </button>
          )}
        </div>
      </div>

      <div className="px-1">
        <h3 className="text-[12px] md:text-[13.5px] font-medium text-gray-300 text-center truncate group-hover:text-white transition-colors duration-300 leading-tight tracking-tight">
          {title}
        </h3>
      </div>
    </div>
  );
});
MovieCard.displayName = "MovieCard";

export const TrendingMovieCard = React.memo(({ movie, index }) => {
  const type = movie?.media_type || (movie?.title ? "movie" : "tv");
  const prefetchHandlers = useHoverPrefetch(type, movie?.id);

  if (!movie) return null;
  const title = movie.title || movie.name;
  const posterSrc = movie.poster_path
    ? `https://image.tmdb.org/t/p/w342${movie.poster_path}`
    : "/No-Poster.png";
  const slug = createSlug(title);
  const toPath = `/movie/${movie.id}/${slug}?type=${type}`;
  const rating = movie.vote_average > 0 ? movie.vote_average.toFixed(1) : null;

  return (
    <div
      data-cursor="view"
      onMouseMove={handleCardPointerMove}
      {...prefetchHandlers}
      className="relative flex-shrink-0 w-full group py-2 snap-start px-1.5"
    >
      <div className="absolute -left-1 bottom-7 md:bottom-6 z-20 select-none pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:scale-105">
        <span
          className="text-[5.5rem] md:text-[7rem] font-black italic leading-none tracking-tighter"
          style={{
            WebkitTextStroke: "1.5px rgba(255, 255, 255, 0.28)",
            WebkitTextFillColor: "rgba(8, 8, 12, 0.88)",
            textShadow: "0 12px 26px rgba(0, 0, 0, 0.95)",
          }}
        >
          {index + 1}
        </span>
      </div>

      <Link to={toPath} className="block w-full relative pl-10 md:pl-14 z-10">
        <div className="relative rounded-md overflow-hidden aspect-[2/3] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] transform group-hover:-translate-y-1.5 border border-white/[0.08] group-hover:border-pink-500/45 bg-[#111115] shadow-[0_8px_22px_rgba(0,0,0,0.45)] group-hover:shadow-[0_26px_48px_-14px_rgba(236,72,153,0.38)]">
          <SmoothPoster
            src={posterSrc}
            alt={title}
            className="w-full h-full object-cover transform-gpu transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
          />

          <div className="absolute inset-0 card-sheen opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-55 group-hover:opacity-95 transition-opacity duration-300" />

          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            {rating && (
              <span className="inline-flex items-center gap-0.5 bg-black/70 backdrop-blur-md text-amber-300 px-1.5 py-0.5 rounded text-[9px] font-bold border border-white/10">
                <Star size={8} fill="currentColor" />
                {rating}
              </span>
            )}
            <span className="bg-black/70 backdrop-blur-md text-gray-200 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider border border-white/10">
              {type}
            </span>
          </div>
        </div>

        <div className="mt-2.5 pl-1 text-center">
          <h3 className="text-[12px] md:text-[13px] font-medium text-gray-300 truncate group-hover:text-pink-400 transition-colors duration-300 tracking-tight">
            {title}
          </h3>
        </div>
      </Link>
    </div>
  );
});
TrendingMovieCard.displayName = "TrendingMovieCard";
