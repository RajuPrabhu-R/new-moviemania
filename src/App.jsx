import React, { useEffect, useState, Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { BASE_URL, API_KEY } from "./api/tmdb";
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
const HOME_CACHE_KEY = "moviemania_home_cache_v1";
const HOME_CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const fetchMovies = async (endpoint) => {
  try {
    const separator = endpoint.includes("?") ? "&" : "?";
    const res = await fetch(
      `${BASE_URL}${endpoint}${separator}api_key=${API_KEY}&include_adult=true`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch {
    return [];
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

const App = () => {
  const [isAppLoading, setIsAppLoading] = useState(true);
  const [isAppLoaded, setIsAppLoaded] = useState(false);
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

  const [trending, setTrending] = useState([]);
  const [tv, setTv] = useState([]);
  const [romance, setRomance] = useState([]);
  const [animeMovies, setAnimeMovies] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [actionMovies, setActionMovies] = useState([]);
  const [matureAnime, setMatureAnime] = useState([]);
  const [curatedNew, setCuratedNew] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const applyData = (payload) => {
      setTrending(payload.trending || []);
      setTv(payload.tv || []);
      setRomance(payload.romance || []);
      setAnimeMovies(payload.animeMovies || []);
      setTopRated(payload.topRated || []);
      setActionMovies(payload.actionMovies || []);
      setMatureAnime(payload.matureAnime || []);
      setCuratedNew(payload.curatedNew || []);
    };

    const loadData = async () => {
      // Serve cached feed immediately if fresh
      try {
        const cachedRaw = sessionStorage.getItem(HOME_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached?.timestamp && Date.now() - cached.timestamp < HOME_CACHE_TTL) {
            applyData(cached.data);
            setIsAppLoading(false);
            setIsAppLoaded(true);
            return;
          }
        }
      } catch {
        // ignore cache parse errors
      }

      setIsAppLoading(true);
      try {
        const corePromise = Promise.all([
          fetchMovies("/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc"),
          fetchMovies("/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_count.desc"),
          fetchMovies("/discover/tv?with_genres=16,10749&with_original_language=ja&sort_by=popularity.desc"),
          fetchMovies("/discover/movie?with_genres=16&with_original_language=ja"),
          fetchMovies("/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_average.desc&vote_count.gte=1000"),
          fetchMovies("/discover/tv?with_genres=16,10759&with_original_language=ja"),
          fetchMovies("/discover/tv?with_genres=16&sort_by=popularity.desc&certification_country=US&certification=TV-MA"),
        ]);

        const curatedPromise = Promise.allSettled(
          MY_PREFERENCE_LIST.map(async (item) => {
            const res = await fetch(
              `${BASE_URL}/${item.type}/${item.id}?api_key=${API_KEY}&include_adult=true`
            );
            if (!res.ok) return null;
            const json = await res.json();
            return json && json.id ? { ...json, media_type: item.type } : null;
          })
        ).then((settled) =>
          settled
            .filter((r) => r.status === "fulfilled" && r.value)
            .map((r) => r.value)
        );

        const [coreResults, curatedResults] = await Promise.all([
          corePromise,
          curatedPromise,
        ]);

        if (cancelled) return;

        const payload = {
          trending: coreResults[0],
          tv: coreResults[1],
          romance: coreResults[2],
          animeMovies: coreResults[3],
          topRated: coreResults[4],
          actionMovies: coreResults[5],
          matureAnime: coreResults[6],
          curatedNew: curatedResults,
        };

        applyData(payload);

        try {
          sessionStorage.setItem(
            HOME_CACHE_KEY,
            JSON.stringify({ timestamp: Date.now(), data: payload })
          );
        } catch {
          // ignore quota errors
        }
      } catch (err) {
        console.error("Failed to load home data:", err);
      } finally {
        if (!cancelled) {
          setIsAppLoading(false);
          setIsAppLoaded(true);
        }
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  const homeProps = {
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
  };

  return (
    <main className="min-h-screen text-[#9ca3af] selection:bg-pink-600 selection:text-white bg-[#050507] animate-fade-in">
      <ThemeProvider>
        <AuthProvider>
          <UserDataProvider>
            <SmoothScrollProvider>
              <MagneticCursor />
              <ScrollProgressBar />
              <Preloader isLoaded={isAppLoaded} />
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
