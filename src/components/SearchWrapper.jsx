import React, { useEffect, useState, useRef, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Loader2, Search as SearchIcon, X, TrendingUp, Star } from "lucide-react";
import { MovieCard } from "./MovieCards.jsx";
import { TopNavBar, MobileMenu, NoResultsFound } from "./AppComponents.jsx";
import InfiniteScrollTrigger from "./InfiniteScrollTrigger.jsx";
import { MovieCardSkeleton } from "../HeroAndMovieCardSkeletons/MovieCardSkeleton.jsx";
import { tmdbFetch, prefetchMediaDetails } from "../api/tmdb";
import { createSlug } from "../utils/helpers";
import gsap from "gsap";

const ANIMATION_GENRE_ID = 16;

const filterAnimatedResults = (items, type) =>
  (items || []).filter((item) => {
    const itemType =
      item.media_type ||
      (type === "movie" ? "movie" : type === "tv" ? "tv" : null);
    const isMovieOrTv = itemType === "movie" || itemType === "tv";
    const hasPoster = Boolean(item.poster_path);
    const isAnimated =
      item.genre_ids && item.genre_ids.includes(ANIMATION_GENRE_ID);
    return isMovieOrTv && hasPoster && isAnimated;
  });

const mergeUnique = (prev, next) => {
  const seen = new Set(prev.map((m) => `${m.id}-${m.media_type || (m.title ? "movie" : "tv")}`));
  const additions = [];
  for (const item of next) {
    const key = `${item.id}-${item.media_type || (item.title ? "movie" : "tv")}`;
    if (!seen.has(key)) {
      seen.add(key);
      additions.push(item);
    }
  }
  return [...prev, ...additions];
};

const SearchWrapper = ({
  isMenuOpen,
  setIsMenuOpen,
  isBlurEnabled,
  setIsBlurEnabled,
  isInMyList,
  toggleMyList,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("s") || "";
  const type = searchParams.get("type") || "multi";

  const [searchTerm, setSearchTerm] = useState(query || "");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [trendingResults, setTrendingResults] = useState([]);
  const [isTrendingLoading, setIsTrendingLoading] = useState(false);

  const [suggestions, setSuggestions] = useState([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchBoxRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setSearchTerm(query || "");
  }, [query]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (searchBoxRef.current) {
        gsap.fromTo(
          searchBoxRef.current,
          { opacity: 0, y: -16, scale: 0.985 },
          { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out", clearProps: "transform" }
        );
      }
    });
    return () => ctx.revert();
  }, []);

  // Live Search Suggestions (Debounced + Cached + AbortController)
  useEffect(() => {
    if (searchTerm.trim().length < 2 || searchTerm.trim() === query) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSuggesting(true);
      setShowSuggestions(true);
      try {
        const endpoint = type === "all" || type === "multi" ? "multi" : type;
        const data = await tmdbFetch(
          `/search/${endpoint}?query=${encodeURIComponent(
            searchTerm.trim()
          )}&language=en-US&page=1`,
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setSuggestions(filterAnimatedResults(data?.results, type).slice(0, 5));
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Suggestions error:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSuggesting(false);
        }
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchTerm, query, type]);

  const handleSuggestionClick = (movie) => {
    const mediaType = movie.media_type || (movie.title ? "movie" : "tv");
    const slug = createSlug(movie.title || movie.name);
    setShowSuggestions(false);
    navigate(`/movie/${movie.id}/${slug}?type=${mediaType}`);
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    if (searchTerm.trim().length >= 2) {
      setShowSuggestions(false);
      navigate(`/search?s=${encodeURIComponent(searchTerm.trim())}&type=${type}`);
      document.activeElement?.blur();
    }
  };

  const clearSearch = useCallback(() => {
    setSearchTerm("");
    setSuggestions([]);
    setShowSuggestions(false);
    navigate("/search");
  }, [navigate]);

  const handleFilterChange = (newType) => {
    if (query) {
      setSearchParams({ s: query, type: newType });
      setPage(1);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        clearSearch();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [clearSearch]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query) return;
    const controller = new AbortController();

    const fetchTrendingAnimation = async () => {
      setIsTrendingLoading(true);
      try {
        const [moviesData, tvData] = await Promise.all([
          tmdbFetch(`/discover/movie?with_genres=${ANIMATION_GENRE_ID}&sort_by=popularity.desc&page=1`, {
            signal: controller.signal,
          }),
          tmdbFetch(`/discover/tv?with_genres=${ANIMATION_GENRE_ID}&sort_by=popularity.desc&page=1`, {
            signal: controller.signal,
          }),
        ]);

        if (controller.signal.aborted) return;

        const combined = [
          ...(moviesData?.results || []).map((m) => ({ ...m, media_type: "movie" })),
          ...(tvData?.results || []).map((t) => ({ ...t, media_type: "tv" })),
        ]
          .filter((item) => item.poster_path)
          .sort((a, b) => b.popularity - a.popularity)
          .slice(0, 18);

        setTrendingResults(combined);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch trending animation:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsTrendingLoading(false);
        }
      }
    };

    fetchTrendingAnimation();
    return () => controller.abort();
  }, [query]);

  useEffect(() => {
    setResults([]);
    setPage(1);
    setTotalPages(1);
  }, [query, type]);

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();

    const fetchSearchResults = async () => {
      if (page === 1) setIsLoading(true);
      else setIsFetchingMore(true);

      try {
        const endpoint = type === "all" || type === "multi" ? "multi" : type;
        const data = await tmdbFetch(
          `/search/${endpoint}?query=${encodeURIComponent(query)}&language=en-US&page=${page}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        const filteredResults = filterAnimatedResults(data?.results, type);

        setResults((prev) =>
          page === 1 ? filteredResults : mergeUnique(prev, filteredResults)
        );
        setTotalPages(data?.total_pages || 1);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Search error:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsFetchingMore(false);
        }
      }
    };

    fetchSearchResults();
    return () => controller.abort();
  }, [query, type, page]);

  const handleLoadMore = useCallback(() => {
    if (!isLoading && !isFetchingMore && page < totalPages) {
      setPage((prevPage) => prevPage + 1);
    }
  }, [isLoading, isFetchingMore, page, totalPages]);

  return (
    <div className="bg-[#050507] min-h-screen text-white animate-fade-in pb-24 lg:ml-20">
      <TopNavBar
        isBlurEnabled={isBlurEnabled}
        setIsBlurEnabled={setIsBlurEnabled}
      />

      <MobileMenu isOpen={isMenuOpen} setIsOpen={setIsMenuOpen} />

      <div className="pt-2 px-4 md:px-8 max-w-[1400px] mx-auto">
        <div className="top-7 mb-20 max-w-3xl mx-auto w-full relative" ref={dropdownRef}>
          <div
            ref={searchBoxRef}
            className={`bg-[#15131C] border border-white/[0.06] shadow-2xl overflow-hidden transition-all duration-300 ${
              showSuggestions ? "rounded-t-3xl rounded-b-md" : "rounded-3xl"
            }`}
          >
            <form onSubmit={handleSearchSubmit} className="flex flex-col p-5 md:p-7">
              <div className="relative flex items-center gap-4 border-b border-white/[0.08] pb-5 z-20">
                <SearchIcon size={24} className="text-gray-400 shrink-0" />
                <div className="flex-1 relative">
                  <input
                    type="text"
                    placeholder="Search titles, series, brands, tags"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => {
                      if (searchTerm.trim().length >= 2) setShowSuggestions(true);
                    }}
                    className="w-full bg-transparent text-white text-[17px] md:text-[19px] placeholder-gray-500 font-medium focus:outline-none"
                    autoFocus
                  />
                </div>

                <button
                  type="button"
                  onClick={clearSearch}
                  className="hidden sm:flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] rounded-lg px-2.5 py-1 text-[11px] font-semibold text-gray-400 transition-colors uppercase tracking-wider cursor-pointer"
                >
                  esc
                </button>

                {searchTerm && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="sm:hidden p-1.5 bg-white/[0.05] rounded-full text-gray-400 hover:text-white cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="pt-6 pb-2 flex items-center justify-center">
                <p className="text-[13px] md:text-[14px] text-gray-400 font-medium text-center flex flex-wrap items-center justify-center gap-1.5 leading-relaxed">
                  Type at least two letters. Press
                  <kbd className="inline-flex items-center justify-center bg-white/[0.06] border border-white/[0.1] rounded-[4px] px-2 py-0.5 text-xs text-gray-300 shadow-sm mx-0.5">
                    ↵
                  </kbd>
                  to see every match.
                </p>
              </div>
            </form>
          </div>

          {showSuggestions && (
            <div className="absolute top-[82px] md:top-[98px] left-0 right-0 bg-[#1A1725] border-x border-b border-white/[0.08] rounded-b-2xl shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-50 overflow-hidden animate-fade-in-up">
              {isSuggesting ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="animate-spin text-pink-500" size={28} />
                </div>
              ) : suggestions.length > 0 ? (
                <div className="flex flex-col">
                  {suggestions.map((movie) => {
                    const title = movie.title || movie.name;
                    const year = (movie.release_date || movie.first_air_date || "").split("-")[0];
                    const mediaType = movie.media_type || (movie.title ? "movie" : "tv");
                    const typeText = mediaType === "tv" ? "Series" : "Movie";

                    return (
                      <div
                        key={movie.id}
                        onMouseEnter={() => prefetchMediaDetails(mediaType, movie.id)}
                        onClick={() => handleSuggestionClick(movie)}
                        className="flex items-center gap-4 px-6 py-3 hover:bg-white/[0.06] cursor-pointer border-b border-white/[0.02] last:border-0 transition-colors group"
                      >
                        <img
                          src={`https://image.tmdb.org/t/p/w92${movie.poster_path}`}
                          alt={title}
                          decoding="async"
                          className="w-10 h-14 object-cover rounded-md shadow-md group-hover:scale-105 transition-transform"
                        />
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-[15px] font-bold text-white/95 line-clamp-1 group-hover:text-pink-400 transition-colors">
                            {title}
                          </span>
                          <div className="flex items-center gap-2 mt-1 text-[12px] font-medium text-gray-500">
                            {year && <span>{year}</span>}
                            {year && <span className="w-1 h-1 bg-gray-600 rounded-full" />}
                            <span>{typeText}</span>
                            {movie.vote_average > 0 && (
                              <>
                                <span className="w-1 h-1 bg-gray-600 rounded-full" />
                                <span className="flex items-center gap-1 text-yellow-500/90">
                                  <Star size={10} fill="currentColor" /> {movie.vote_average.toFixed(1)}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full p-4 text-[13px] text-center text-pink-400 font-bold hover:bg-pink-600/10 transition-colors uppercase tracking-wider cursor-pointer"
                  >
                    View all results for "{searchTerm}"
                  </button>
                </div>
              ) : (
                <div className="py-6 px-6 text-center">
                  <p className="text-[14px] text-gray-400 font-medium">No quick suggestions found.</p>
                  <p className="text-[12px] text-gray-500 mt-1">Press Enter to search deep in the database.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 gap-x-3 gap-y-6">
            {Array.from({ length: 10 }).map((_, idx) => (
              <MovieCardSkeleton key={`search-skel-${idx}`} />
            ))}
          </div>
        ) : !query ? (
          <div className="animate-fade-in-up">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp size={20} className="text-pink-500" />
              <h2 className="text-lg font-bold text-white/90">Popular Right Now</h2>
            </div>

            {isTrendingLoading ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <MovieCardSkeleton key={`trend-skel-${idx}`} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6">
                {trendingResults.map((movie, idx) => (
                  <MovieCard
                    key={`trending-${movie.id}-${idx}`}
                    movie={movie}
                    isBlurEnabled={isBlurEnabled}
                    isInMyList={isInMyList}
                    toggleMyList={toggleMyList}
                  />
                ))}
              </div>
            )}
          </div>
        ) : results.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <h2 className="text-lg font-bold text-white/90">
                Results for <span className="text-pink-400">"{query}"</span>
              </h2>
              <div className="flex items-center gap-1 bg-white/[0.03] p-1 rounded-xl border border-white/[0.08] shadow-sm">
                {[
                  { id: "multi", label: "All" },
                  { id: "tv", label: "Series" },
                  { id: "movie", label: "Movies" },
                ].map((tab) => {
                  const active =
                    tab.id === "multi" ? type === "multi" || type === "all" : type === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleFilterChange(tab.id)}
                      className={`px-4 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        active
                          ? "bg-pink-600 text-white shadow-md"
                          : "text-gray-500 hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 gap-x-3 gap-y-6 animate-fade-in-up">
              {results.map((movie, idx) => (
                <MovieCard
                  key={`search-${movie.id}-${idx}`}
                  movie={movie}
                  isBlurEnabled={isBlurEnabled}
                  isInMyList={isInMyList}
                  toggleMyList={toggleMyList}
                />
              ))}
            </div>
            <InfiniteScrollTrigger
              onTrigger={handleLoadMore}
              hasMore={page < totalPages}
              isLoading={isFetchingMore}
            />
          </>
        ) : (
          <NoResultsFound query={query} />
        )}
      </div>
    </div>
  );
};

export default SearchWrapper;
