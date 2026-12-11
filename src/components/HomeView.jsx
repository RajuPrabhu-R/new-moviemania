import { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ArrowUpRight } from "lucide-react";
import InfiniteScrollTrigger from "./InfiniteScrollTrigger.jsx";
import { HeroBanner } from "./HeroBanner.jsx";
import {
  MovieRow,
  MobileMenu,
  NoResultsFound,
  TopNavBar,
  AmbientBackdrop,
} from "./AppComponents.jsx";
import { MovieCard } from "./MovieCards.jsx";
import { tmdbFetch } from "../api/tmdb";
import { useUserData } from "../UserDataContext";
import { MovieCardSkeleton } from "../HeroAndMovieCardSkeletons/MovieCardSkeleton.jsx";
import { useSmoothScroll } from "./SmoothScrollProvider.jsx";

const ROW_ENDPOINTS = {
  trending: "/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&page=",
  tv: "/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_count.desc&page=",
  romance: "romance",
  animeMovies: "/discover/movie?with_genres=16&with_original_language=ja&page=",
  topRated: "/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_average.desc&vote_count.gte=1000&page=",
  matureAnime: "/discover/tv?with_genres=16&sort_by=popularity.desc&certification_country=US&certification=TV-MA&page=",
  actionMovies: "/discover/tv?with_genres=16,10759&with_original_language=ja&page=",
  curated: "curated",
};

const mergeUniqueMovies = (prev, next) => {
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

const HomeView = ({
  trending,
  tv,
  romance,
  animeMovies,
  topRated,
  actionMovies,
  matureAnime,
  curatedNew,
  isMenuOpen,
  setIsMenuOpen,
  isInitialLoading,
  isBlurEnabled,
  setIsBlurEnabled,
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { scrollToTop } = useSmoothScroll();

  const urlViewId = searchParams.get("view");
  const urlGenreId = searchParams.get("genre");
  const urlGenreName = searchParams.get("genreName");
  const urlMedia = searchParams.get("media") || "tv";

  const isSpecialView = Boolean(urlViewId || urlGenreId);
  const activeKey = urlViewId || (urlGenreId ? `genre:${urlGenreId}:${urlMedia}` : null);

  const [selectedRowResults, setSelectedRowResults] = useState([]);
  const [rowLoadMoreData, setRowLoadMoreData] = useState({
    id: activeKey,
    page: 1,
    total_pages: 1,
  });
  const [isRowLoading, setIsRowLoading] = useState(false);

  const { watchHistory, removeFromHistory, isInMyList, toggleMyList } = useUserData();
  const history = watchHistory || [];

  const heroHandPicked = useMemo(() => {
    const validCurated = (curatedNew || []).filter((item) => item.backdrop_path);
    return validCurated.length > 0 ? validCurated : trending || [];
  }, [curatedNew, trending]);

  const seedMap = useMemo(
    () => ({
      trending,
      tv,
      romance,
      animeMovies,
      topRated,
      actionMovies,
      matureAnime,
      curated: curatedNew,
    }),
    [trending, tv, romance, animeMovies, topRated, actionMovies, matureAnime, curatedNew]
  );

  const fetchCategoryData = useCallback(
    async (viewId, genreId, mediaType, page, signal) => {
      let results = [];
      let totalPages = 1;

      try {
        if (genreId) {
          const media = mediaType === "movie" ? "movie" : "tv";
          const data = await tmdbFetch(
            `/discover/${media}?with_genres=${genreId}&with_original_language=ja&sort_by=popularity.desc&page=${page}`,
            { signal }
          );
          results = (data?.results || []).map((item) => ({ ...item, media_type: media }));
          totalPages = data?.total_pages || 1;
        } else if (viewId === "curated") {
          results = curatedNew;
          totalPages = 1;
        } else if (viewId === "romance") {
          const [tvData, movieData] = await Promise.all([
            tmdbFetch(`/discover/tv?with_genres=16,10749&with_original_language=ja&page=${page}`, {
              signal,
            }),
            tmdbFetch(`/discover/movie?with_genres=16,10749&with_original_language=ja&page=${page}`, {
              signal,
            }),
          ]);
          results = [...(tvData?.results || []), ...(movieData?.results || [])].sort(
            (a, b) => b.popularity - a.popularity
          );
          totalPages = Math.max(tvData?.total_pages || 1, movieData?.total_pages || 1);
        } else if (ROW_ENDPOINTS[viewId]) {
          const data = await tmdbFetch(`${ROW_ENDPOINTS[viewId]}${page}`, { signal });
          results = data?.results || [];
          totalPages = data?.total_pages || 1;
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          console.error(err);
        }
      }
      return { results, totalPages };
    },
    [curatedNew]
  );

  useEffect(() => {
    if (!activeKey) {
      setSelectedRowResults([]);
      setRowLoadMoreData({ id: null, page: 1, total_pages: 1 });
      return;
    }

    const controller = new AbortController();
    const seeded = !urlGenreId && urlViewId ? seedMap[urlViewId] : null;
    const hasSeed = Array.isArray(seeded) && seeded.length > 0;

    if (hasSeed) {
      setSelectedRowResults(seeded);
      setIsRowLoading(false);
    } else {
      setSelectedRowResults([]);
      setIsRowLoading(true);
    }

    const initLoad = async () => {
      const { results, totalPages } = await fetchCategoryData(
        urlViewId,
        urlGenreId,
        urlMedia,
        1,
        controller.signal
      );
      if (!controller.signal.aborted) {
        if (results.length > 0 || !hasSeed) {
          setSelectedRowResults(results);
        }
        setRowLoadMoreData({
          id: activeKey,
          page: 1,
          total_pages: Math.min(totalPages, 500),
        });
        setIsRowLoading(false);
      }
    };

    initLoad();
    return () => {
      controller.abort();
    };
  }, [activeKey, urlViewId, urlGenreId, urlMedia, fetchCategoryData, seedMap]);

  useEffect(() => {
    const handleSearchShortcut = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toUpperCase() === "K") {
        e.preventDefault();
        navigate("/search");
      }
    };

    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, [navigate]);

  const handleLoadMoreRow = useCallback(async () => {
    if (isRowLoading || rowLoadMoreData.page >= rowLoadMoreData.total_pages) return;
    setIsRowLoading(true);
    const nextPage = rowLoadMoreData.page + 1;
    const { results } = await fetchCategoryData(urlViewId, urlGenreId, urlMedia, nextPage);
    setSelectedRowResults((prev) => mergeUniqueMovies(prev, results));
    setRowLoadMoreData((prev) => ({ ...prev, page: nextPage }));
    setIsRowLoading(false);
  }, [
    isRowLoading,
    rowLoadMoreData.page,
    rowLoadMoreData.total_pages,
    fetchCategoryData,
    urlViewId,
    urlGenreId,
    urlMedia,
  ]);

  const handleBack = () => {
    scrollToTop();
    navigate("/");
  };

  const getPageTitle = () => {
    if (urlGenreName) return `${urlGenreName} Anime`;
    if (urlViewId === "matureAnime") return "18+ Mature Content";
    if (urlViewId === "curated") return "Hand-Picked For You";
    if (urlViewId === "animeMovies") return "Anime Movies";
    if (urlViewId === "actionMovies") return "Action Anime";
    if (urlViewId === "topRated") return "Top Rated";
    if (urlViewId === "tv") return "Popular Series";
    if (urlViewId === "trending") return "Trending Anime";
    if (urlViewId === "romance") return "Romance Anime";
    return urlViewId || "Browse";
  };

  const rows = useMemo(
    () => [
      { title: "Trending Anime", movies: trending, loading: isInitialLoading },
      { title: "Hand-Picked for You", movies: curatedNew, loading: isInitialLoading },
      { title: "Top Rated Anime", movies: topRated, loading: isInitialLoading },
      { title: "Popular Anime Series", movies: tv, loading: isInitialLoading },
      { title: "Romance Anime", movies: romance, loading: isInitialLoading },
      { title: "Anime Movies", movies: animeMovies, loading: isInitialLoading },
      { title: "Action Anime", movies: actionMovies, loading: isInitialLoading },
      { title: "18+ Mature Anime", movies: matureAnime, loading: isInitialLoading },
    ],
    [
      trending,
      curatedNew,
      topRated,
      tv,
      romance,
      animeMovies,
      actionMovies,
      matureAnime,
      isInitialLoading,
    ]
  );

  return (
    <div className="min-h-screen text-white relative flex flex-col animate-fade-in bg-[#050507] overflow-x-clip">
      {/* <AmbientBackdrop /> */}

      <TopNavBar
        isBlurEnabled={isBlurEnabled}
        setIsBlurEnabled={setIsBlurEnabled}
      />

      <MobileMenu isOpen={isMenuOpen} setIsOpen={setIsMenuOpen} />

      <div className="relative z-10">
        {!isSpecialView && (
          <HeroBanner heroMovies={heroHandPicked} isLoading={isInitialLoading} />
        )}

        <div className="relative z-20 mb-10 lg:pl-20">
          {isSpecialView ? (
            <div className="pt-10 max-sm:px-5 px-10 min-h-screen">
              <div className="flex items-center gap-3.5 mb-8">
                <button
                  onClick={handleBack}
                  className="flex items-center justify-center text-white/90 hover:text-white transition-all bg-white/[0.07] hover:bg-pink-500/20 p-2.5 rounded-full backdrop-blur-md border border-white/15 hover:border-pink-500/40 cursor-pointer active:scale-95"
                  aria-label="Go back"
                >
                  <ChevronLeft size={20} />
                </button>
                <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-pink-500 to-purple-600" />
                <h1
                  className="text-xl md:text-2xl font-extrabold uppercase tracking-wide bg-gradient-to-r from-white via-white to-pink-200 bg-clip-text text-transparent"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {getPageTitle()}
                </h1>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-3 lg:gap-x-4 gap-y-6">
                {selectedRowResults.map((movie, idx) => (
                  <MovieCard
                    key={`${movie.id}-${idx}-special`}
                    movie={movie}
                    isBlurEnabled={isBlurEnabled}
                    isCurated={urlViewId === "curated"}
                    isInMyList={isInMyList}
                    toggleMyList={toggleMyList}
                  />
                ))}

                {isRowLoading &&
                  [...Array(10)].map((_, idx) => (
                    <MovieCardSkeleton key={`home-skel-${idx}`} />
                  ))}

                {!isRowLoading && selectedRowResults.length === 0 && (
                  <NoResultsFound query={getPageTitle()} />
                )}
              </div>

              <InfiniteScrollTrigger
                onTrigger={handleLoadMoreRow}
                hasMore={rowLoadMoreData.page < rowLoadMoreData.total_pages}
                isLoading={isRowLoading}
              />
            </div>
          ) : (
            <div className="pb-10 space-y-2 mt-2 md:mt-4">
              {history.length > 0 && (
                <MovieRow
                  indexLabel="00"
                  title="Your Recent History"
                  movies={history}
                  onRemoveItem={removeFromHistory}
                  isLoading={false}
                  isBlurEnabled={isBlurEnabled}
                />
              )}
              {rows.map((row, idx) => (
                <MovieRow
                  key={row.title}
                  indexLabel={String(idx + 1).padStart(2, "0")}
                  title={row.title}
                  movies={row.movies}
                  isLoading={row.loading}
                  isBlurEnabled={isBlurEnabled}
                  isInMyList={isInMyList}
                  toggleMyList={toggleMyList}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Monumental Editorial Footer */}
      <footer className="relative z-10 w-full lg:pl-20 pb-28 lg:pb-14 pt-14 border-t border-white/[0.08] bg-gradient-to-t from-black via-[#060609] to-transparent">
        <div className="max-w-[1440px] mx-auto px-6 md:px-10 flex flex-col gap-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-pink-400/80 mb-3">
                Curated Anime Cinema
              </p>
              <div className="flex items-baseline gap-0.5 select-none">
                <span
                  className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Movie
                </span>
                <span
                  className="text-4xl sm:text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500 tracking-tight"
                  style={{ fontFamily: "'Cooljazz', sans-serif" }}
                >
                  Mania
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {[
                { label: "Trending", to: "/?view=trending" },
                { label: "Series", to: "/?view=tv" },
                { label: "Movies", to: "/?view=animeMovies" },
                { label: "Search", to: "/search" },
                { label: "History", to: "/history" },
                { label: "My List", to: "/my-list" },
              ].map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className="group inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-gray-300 hover:text-white transition-all"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight
                    size={12}
                    className="opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
            <p>
              © 2026 <span className="text-white/85 font-semibold">MovieMania</span>. Crafted for smooth streaming.
            </p>
            <div className="flex items-center gap-5">
              <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-gray-400">
                Quick Search
                <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-gray-300">
                  ⌘K
                </kbd>
              </span>
              <a
                href="/dmca"
                className="text-pink-400/90 hover:text-pink-300 hover:underline font-medium transition-colors"
              >
                DMCA Notice &amp; Takedown Policy
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomeView;
