import React, { useEffect, useState, Suspense, lazy, useMemo } from "react";
import { Routes, Route } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { fetchMovies, tmdbFetch, runWithConcurrency } from "./api/tmdb";
import { AuthProvider } from "./AuthContext.jsx";
import { UserDataProvider } from "./UserDataContext.jsx";
import { MY_PREFERENCE_LIST } from "./config/MypreferenceList.js";
import { ThemeProvider } from "./ThemeContext.jsx";
import { Preloader, ScrollToTopButton } from "./components/AppComponents.jsx";
import { SmoothScrollProvider } from "./components/SmoothScrollProvider.jsx";
import { MagneticCursor, ScrollProgressBar } from "./components/AwwwardsEffects.jsx";
import BottomNav from "./components/BottomNav.jsx";

const HomeView = lazy(() => import("./components/HomeView.jsx"));
const SearchWrapper = lazy(() => import("./components/SearchWrapper.jsx"));
const Login = lazy(() => import("./components/Login.jsx"));
const ForgotPassword = lazy(() => import("./components/ForgotPassword.jsx"));
const Profile = lazy(() => import("./components/DashBoard.jsx"));

const MovieDetailsWrapper = lazy(() =>
  import("./components/MovieDetailsWrapper.jsx").then((m) => ({
    default: m.MovieDetailsWrapper,
  }))
);
const PlayerScreenWrapper = lazy(() =>
  import("./components/PlayerScreenWrapper.jsx").then((m) => ({
    default: m.PlayerScreenWrapper,
  }))
);
const WatchHistoryView = lazy(() =>
  import("./components/LibraryViews.jsx").then((m) => ({
    default: m.WatchHistoryView,
  }))
);
const MyListView = lazy(() =>
  import("./components/LibraryViews.jsx").then((m) => ({
    default: m.MyListView,
  }))
);

const BLUR_SETTING_KEY = "moviemania_blur_settings";
const HOME_CACHE_KEY = "moviemania_home_cache_v2";
const HOME_CACHE_FRESH_TTL = 10 * 60 * 1000; // 10 minutes
const HOME_CACHE_STALE_TTL = 2 * 60 * 60 * 1000; // 2 hours SWR window
const PRIORITY_CURATED_COUNT = 6;

const readHomeCache = () => {
  try {
    const raw =
      localStorage.getItem(HOME_CACHE_KEY) ||
      sessionStorage.getItem(HOME_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.timestamp || !parsed?.data) return null;
    const age = Date.now() - parsed.timestamp;
    if (age > HOME_CACHE_STALE_TTL) return null;
    return {
      data: parsed.data,
      isFresh: age < HOME_CACHE_FRESH_TTL,
    };
  } catch {
    return null;
  }
};

const writeHomeCache = (payload) => {
  try {
    const serialized = JSON.stringify({
      timestamp: Date.now(),
      data: payload,
    });
    localStorage.setItem(HOME_CACHE_KEY, serialized);
  } catch {
    // ignore storage quota errors
  }
};

const PageFallbackLoader = () => (
  <div className="min-h-screen bg-[#050507] flex flex-col gap-3 items-center justify-center text-gray-400">
    <Loader2
      size={36}
      className="animate-spin text-pink-500 drop-shadow-[0_0_12px_rgba(236,72,153,0.75)]"
    />
    <span className="text-xs font-medium uppercase tracking-[0.25em] text-gray-500">
      Loading
    </span>
  </div>
);

const fetchCuratedItem = async (item, signal) => {
  try {
    const json = await tmdbFetch(`/${item.type}/${item.id}`, {
      signal,
      ttl: 30 * 60 * 1000,
    });
    return json && json.id ? { ...json, media_type: item.type } : null;
  } catch {
    return null;
  }
};

const App = () => {
  const initialCache = useMemo(() => readHomeCache(), []);

  const [isAppLoading, setIsAppLoading] = useState(!initialCache);
  const [isAppLoaded, setIsAppLoaded] = useState(Boolean(initialCache));
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [isBlurEnabled, setIsBlurEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(BLUR_SETTING_KEY);
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(BLUR_SETTING_KEY, JSON.stringify(isBlurEnabled));
    } catch {
      // ignore storage errors
    }
  }, [isBlurEnabled]);

  const [trending, setTrending] = useState(() => initialCache?.data?.trending || []);
  const [tv, setTv] = useState(() => initialCache?.data?.tv || []);
  const [romance, setRomance] = useState(() => initialCache?.data?.romance || []);
  const [animeMovies, setAnimeMovies] = useState(() => initialCache?.data?.animeMovies || []);
  const [topRated, setTopRated] = useState(() => initialCache?.data?.topRated || []);
  const [actionMovies, setActionMovies] = useState(() => initialCache?.data?.actionMovies || []);
  const [matureAnime, setMatureAnime] = useState(() => initialCache?.data?.matureAnime || []);
  const [curatedNew, setCuratedNew] = useState(() => initialCache?.data?.curatedNew || []);

  useEffect(() => {
    // If cache is still fresh, skip background revalidation
    if (initialCache?.isFresh) return;

    const controller = new AbortController();
    const hasWarmCache = Boolean(initialCache);

    const applyCoreData = (payload) => {
      setTrending(payload.trending || []);
      setTv(payload.tv || []);
      setRomance(payload.romance || []);
      setAnimeMovies(payload.animeMovies || []);
      setTopRated(payload.topRated || []);
      setActionMovies(payload.actionMovies || []);
      setMatureAnime(payload.matureAnime || []);
    };

    const loadData = async () => {
      if (!hasWarmCache) {
        setIsAppLoading(true);
      }

      try {
        const priorityList = MY_PREFERENCE_LIST.slice(0, PRIORITY_CURATED_COUNT);
        const remainingList = MY_PREFERENCE_LIST.slice(PRIORITY_CURATED_COUNT);

        // Phase 1: Core rows + top curated hero items in parallel
        const [coreResults, priorityCurated] = await Promise.all([
          Promise.all([
            fetchMovies("/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc", { signal: controller.signal }),
            fetchMovies("/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_count.desc", { signal: controller.signal }),
            fetchMovies("/discover/tv?with_genres=16,10749&with_original_language=ja&sort_by=popularity.desc", { signal: controller.signal }),
            fetchMovies("/discover/movie?with_genres=16&with_original_language=ja", { signal: controller.signal }),
            fetchMovies("/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_average.desc&vote_count.gte=1000", { signal: controller.signal }),
            fetchMovies("/discover/tv?with_genres=16,10759&with_original_language=ja", { signal: controller.signal }),
            fetchMovies("/discover/tv?with_genres=16&sort_by=popularity.desc&certification_country=US&certification=TV-MA", { signal: controller.signal }),
          ]),
          runWithConcurrency(
            priorityList.map((item) => () => fetchCuratedItem(item, controller.signal)),
            6
          ).then((items) => items.filter(Boolean)),
        ]);

        if (controller.signal.aborted) return;

        const corePayload = {
          trending: coreResults[0],
          tv: coreResults[1],
          romance: coreResults[2],
          animeMovies: coreResults[3],
          topRated: coreResults[4],
          actionMovies: coreResults[5],
          matureAnime: coreResults[6],
        };

        applyCoreData(corePayload);
        if (priorityCurated.length > 0 || !hasWarmCache) {
          setCuratedNew(priorityCurated);
        }

        // Unblock the UI & preloader right after Phase 1 completes
        setIsAppLoading(false);
        setIsAppLoaded(true);

        // Phase 2: Stream remaining curated items with bounded concurrency
        const remainingCurated = remainingList.length
          ? await runWithConcurrency(
              remainingList.map((item) => () => fetchCuratedItem(item, controller.signal)),
              6
            ).then((items) => items.filter(Boolean))
          : [];

        if (controller.signal.aborted) return;

        const fullCurated = [...priorityCurated, ...remainingCurated];
        setCuratedNew(fullCurated);

        writeHomeCache({
          ...corePayload,
          curatedNew: fullCurated,
        });
      } catch (err) {
        if (err?.name !== "AbortError") {
          console.error("Failed to load home data:", err);
        }
        if (!controller.signal.aborted) {
          setIsAppLoading(false);
          setIsAppLoaded(true);
        }
      }
    };

    loadData();
    return () => {
      controller.abort();
    };
  }, [initialCache]);

  // Preload high-frequency route chunks during browser idle time
  useEffect(() => {
    if (!isAppLoaded) return;

    const preloadChunks = () => {
      import("./components/MovieDetailsWrapper.jsx");
      import("./components/SearchWrapper.jsx");
      import("./components/PlayerScreenWrapper.jsx");
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(preloadChunks, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(preloadChunks, 1200);
    return () => clearTimeout(timer);
  }, [isAppLoaded]);

  const homeProps = useMemo(
    () => ({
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
      isInitialLoading: isAppLoading,
      isBlurEnabled,
      setIsBlurEnabled,
    }),
    [
      trending,
      tv,
      romance,
      animeMovies,
      topRated,
      actionMovies,
      matureAnime,
      curatedNew,
      isMenuOpen,
      isAppLoading,
      isBlurEnabled,
    ]
  );

  return (
    <main className="min-h-screen text-[#9ca3af] selection:bg-pink-600 selection:text-white bg-[#050507] animate-fade-in">
      <ThemeProvider>
        <AuthProvider>
          <UserDataProvider>
            <SmoothScrollProvider>
              <MagneticCursor />
              <ScrollProgressBar />
              <Preloader isLoaded={isAppLoaded} skipOnWarmStart={Boolean(initialCache)} />
              <ScrollToTopButton />

              <Suspense fallback={<PageFallbackLoader />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/" element={<HomeView {...homeProps} />} />
                  <Route
                    path="/profile"
                    element={
                      <Profile
                        isMenuOpen={isMenuOpen}
                        setIsMenuOpen={setIsMenuOpen}
                        isBlurEnabled={isBlurEnabled}
                        setIsBlurEnabled={setIsBlurEnabled}
                      />
                    }
                  />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/search" element={<SearchWrapper {...homeProps} />} />
                  <Route
                    path="/movie/:id/:slug"
                    element={
                      <MovieDetailsWrapper
                        isBlurEnabled={isBlurEnabled}
                        setIsBlurEnabled={setIsBlurEnabled}
                      />
                    }
                  />
                  <Route
                    path="/watch/:mediaType/:id/:slug"
                    element={
                      <PlayerScreenWrapper
                        isBlurEnabled={isBlurEnabled}
                        setIsBlurEnabled={setIsBlurEnabled}
                      />
                    }
                  />
                  <Route
                    path="/history"
                    element={
                      <WatchHistoryView
                        isBlurEnabled={isBlurEnabled}
                        setIsBlurEnabled={setIsBlurEnabled}
                      />
                    }
                  />
                  <Route
                    path="/my-list"
                    element={
                      <MyListView
                        isBlurEnabled={isBlurEnabled}
                        setIsBlurEnabled={setIsBlurEnabled}
                      />
                    }
                  />
                </Routes>
              </Suspense>

              <BottomNav />
            </SmoothScrollProvider>
          </UserDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </main>
  );
};

export default App;
