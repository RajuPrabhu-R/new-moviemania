import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import {
  ChevronDown,
  SkipBack,
  SkipForward,
  Loader2,
  Search,
  X,
  Play,
  ArrowLeft,
  ListVideo,
  PanelRightClose,
  Eye,
  EyeOff,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import gsap from "gsap";

import "@vidstack/react/player/styles/default/theme.css";
import "@vidstack/react/player/styles/default/layouts/video.css";
import { MediaPlayer, MediaProvider } from "@vidstack/react";
import { DefaultVideoLayout, defaultLayoutIcons } from "@vidstack/react/player/layouts/default";

import { CUSTOM_EMBED_LINKS } from "../data/customEmbedLinks";
import { CUSTOM_EMBED_LINKS_2 } from "../data/customEmbedLinks2";
import { CUSTOM_EPISODE_RANGES } from "../data/customEpisodeRanges";
import RelatedContent from "./RelatedContent";
import {
  fetchSeasonEpisodes,
  prefetchSeasonEpisodes,
  formatSeasonEpisodes,
} from "../api/tmdb";
import AutoPlayOverlay from "./AutoPlayOverlay";
import { useUserData } from "../UserDataContext";
import { createSlug } from "../utils/helpers";

const JELLYFIN_HOST = import.meta.env.VITE_JELLYFIN_HOST;
const JELLYFIN_API_KEY = "996a15ff072343d7aaf057bbcfa6bea2";

// ===================================================================
// 1. EPISODES LIST
// ===================================================================
const EpisodesList = ({
  tvId,
  seasons,
  onEpisodeClick,
  onSeasonSelect,
  currentPlayingSeasonNumber,
  currentPlayingEpisodeNumber,
  selectedSeason,
  episodeFilter,
  isBlurEnabled,
  movie,
}) => {
  const [episodes, setEpisodes] = useState([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [error, setError] = useState(null);
  const activeEpisodeRef = useRef(null);
  const episodesWrapperRef = useRef(null);
  const lastAnimatedSeasonRef = useRef(null);

  const fetchEpisodes = useCallback(
    async (seasonNumber, signal) => {
      if (!tvId || seasonNumber === undefined || seasonNumber === null) return;

      setLoadingEpisodes(true);
      setError(null);
      try {
        const data = await fetchSeasonEpisodes(tvId, seasonNumber, { signal });
        if (signal?.aborted) return;

        if (!data || data.success === false) {
          setError("Failed to load episodes for this season.");
          setEpisodes([]);
          const currentSeasonData =
            seasons.find((s) => s.season_number === seasonNumber) || null;
          onSeasonSelect(currentSeasonData);
          return;
        }

        const formattedEpisodes = formatSeasonEpisodes(tvId, data.episodes || []);
        setEpisodes(formattedEpisodes);
        onSeasonSelect({ ...data, episodes: formattedEpisodes });

        // Prefetch next season silently
        const idx = seasons.findIndex((s) => s.season_number === seasonNumber);
        if (idx !== -1 && idx + 1 < seasons.length) {
          prefetchSeasonEpisodes(tvId, seasons[idx + 1].season_number);
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          setError("Error fetching episodes.");
        }
      } finally {
        if (!signal?.aborted) {
          setLoadingEpisodes(false);
        }
      }
    },
    [tvId, seasons, onSeasonSelect]
  );

  useEffect(() => {
    if (!selectedSeason) return;
    const controller = new AbortController();
    fetchEpisodes(selectedSeason.season_number, controller.signal);
    return () => controller.abort();
  }, [selectedSeason, fetchEpisodes]);

  useEffect(() => {
    if (!loadingEpisodes && activeEpisodeRef.current) {
      activeEpisodeRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [loadingEpisodes, currentPlayingEpisodeNumber, currentPlayingSeasonNumber]);

  const filteredEpisodes = episodes.filter((episode) => {
    if (!episode || !episode.id) return false;
    if (!episodeFilter) return true;
    const query = episodeFilter.toLowerCase();
    const matchesName = episode.name?.toLowerCase().includes(query);
    const matchesNumber = String(episode.combined_episode_number).includes(query);
    return matchesName || matchesNumber;
  });

  // Animate list once when a season loads, never on filter keystrokes
  useEffect(() => {
    const seasonNum = selectedSeason?.season_number;
    if (
      !loadingEpisodes &&
      episodes.length > 0 &&
      episodesWrapperRef.current &&
      lastAnimatedSeasonRef.current !== seasonNum
    ) {
      lastAnimatedSeasonRef.current = seasonNum;
      const ctx = gsap.context(() => {
        gsap.fromTo(
          episodesWrapperRef.current.children,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.025,
            duration: 0.3,
            ease: "power2.out",
            clearProps: "all",
          }
        );
      });
      return () => ctx.revert();
    }
  }, [loadingEpisodes, episodes.length, selectedSeason?.season_number]);

  return (
    <div className="w-full">
      {loadingEpisodes && (
        <div className="space-y-4 py-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="flex animate-pulse items-center gap-3 rounded-xl bg-neutral-900/40 p-2.5"
            >
              <div className="aspect-video w-28 flex-shrink-0 rounded-md bg-neutral-800 sm:w-32" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-neutral-800" />
                <div className="h-3 w-1/4 rounded bg-neutral-800/60" />
                <div className="h-3 w-full rounded bg-neutral-800/40" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <div className="p-4 text-center text-sm text-pink-500">{error}</div>}

      {!loadingEpisodes && !error && (
        <div ref={episodesWrapperRef} className="space-y-3">
          {filteredEpisodes.length > 0 ? (
            filteredEpisodes.map((episode) => {
              const episodeNumber = episode.combined_episode_number || "N/A";
              const episodeName = episode.name || `Episode ${episodeNumber}`;
              const isCurrentEpisode =
                episode.season_number === currentPlayingSeasonNumber &&
                episode.combined_episode_number === currentPlayingEpisodeNumber;

              return (
                <div
                  key={episode.id}
                  ref={isCurrentEpisode ? activeEpisodeRef : null}
                  onClick={() => onEpisodeClick(episode)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onEpisodeClick(episode);
                    }
                  }}
                  className={`group block w-full cursor-pointer rounded-xl p-2.5 text-left transition-all duration-200 ${
                    isCurrentEpisode
                      ? "bg-gradient-to-r from-pink-600/15 via-pink-600/5 to-transparent ring-1 ring-pink-500/45 shadow-[0_8px_24px_-8px_rgba(236,72,153,0.35)]"
                      : "hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative aspect-video w-28 flex-shrink-0 overflow-hidden rounded-md bg-neutral-900 sm:w-32">
                      <img
                        src={
                          episode.still_path
                            ? `https://image.tmdb.org/t/p/w300${episode.still_path}`
                            : movie?.backdrop_path
                            ? `https://image.tmdb.org/t/p/w500${movie.backdrop_path}`
                            : "/No-Poster.png"
                        }
                        alt={`S${episode.season_number} E${episodeNumber}`}
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                          movie?.adult && isBlurEnabled ? "scale-110 blur-xl" : ""
                        }`}
                      />

                      <div
                        className={`absolute inset-0 flex items-center justify-center transition-colors ${
                          isCurrentEpisode
                            ? "bg-black/45"
                            : "bg-black/35 group-hover:bg-black/50"
                        }`}
                      >
                        {isCurrentEpisode ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-pink-400/50 bg-pink-600 shadow-lg shadow-pink-600/40">
                            <div className="flex h-3 items-end gap-[2.5px]">
                              <span className="h-2 w-[2.5px] animate-[pulse_0.75s_ease-in-out_infinite] rounded-full bg-white" />
                              <span className="h-3 w-[2.5px] animate-[pulse_0.55s_ease-in-out_infinite_0.2s] rounded-full bg-white" />
                              <span className="h-1.5 w-[2.5px] animate-[pulse_0.85s_ease-in-out_infinite_0.35s] rounded-full bg-white" />
                            </div>
                          </div>
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/75 bg-black/55 text-white transition-transform group-hover:scale-110">
                            <Play size={13} fill="currentColor" className="ml-0.5" />
                          </div>
                        )}
                      </div>

                      {isCurrentEpisode && (
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-pink-500 to-rose-500" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4
                        className={`line-clamp-1 text-xs font-semibold leading-snug sm:text-sm ${
                          isCurrentEpisode ? "text-pink-400" : "text-white"
                        }`}
                      >
                        {episodeNumber}. {episodeName}
                      </h4>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-neutral-400 sm:text-xs">
                        <span>{episode.runtime ? `${episode.runtime}m` : "24m"}</span>
                        {isCurrentEpisode && (
                          <span className="inline-flex items-center gap-1 rounded border border-pink-500/35 bg-pink-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-pink-300">
                            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-pink-400" />
                            Playing
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-neutral-400">
                    {episode.overview ||
                      movie?.overview ||
                      "No description available for this episode."}
                  </p>
                </div>
              );
            })
          ) : (
            <div className="py-8 text-center text-sm text-neutral-500">
              {episodeFilter
                ? `No episodes found matching "${episodeFilter}".`
                : "No episodes available for this season."}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const MemoizedEpisodesList = React.memo(EpisodesList);
MemoizedEpisodesList.displayName = "EpisodesList";

// ===================================================================
// 2. PLAYER SCREEN (inner)
// ===================================================================
const PlayerScreenInner = ({ movie, isTV, isBlurEnabled, setIsBlurEnabled, recommendations }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToHistory } = useUserData();

  const [showAgePrompt, setShowAgePrompt] = useState(false);

  const title = movie?.title || movie?.name;
  const slug = useMemo(() => createSlug(title), [title]);

  const initialSeason = parseInt(searchParams.get("s"), 10) || 1;
  const initialEpisode = parseInt(searchParams.get("e"), 10) || 1;

  const seasons = useMemo(() => movie.seasons || [], [movie.seasons]);
  const [jellyfinSource, setJellyfinSource] = useState(null);

  const seasonDropdownRef = useRef(null);
  const playerRef = useRef(null);
  const isTransitioningRef = useRef(false);
  const iframeRef = useRef(null);
  const isFirstMountRef = useRef(true);

  const screenRef = useRef(null);
  const videoContainerRef = useRef(null);
  const sidebarInnerRef = useRef(null);
  const landscapeTimerRef = useRef(null);
  const jellyfinSeriesCacheRef = useRef(new Map());
  const jellyfinSeasonCacheRef = useRef(new Map());
  const nextCountdownRef = useRef(null);

  const releaseYear = (movie?.release_date || movie?.first_air_date || "").slice(0, 4);

  const [isSearching, setIsSearching] = useState(false);
  const [isSwitchingEpisode, setIsSwitchingEpisode] = useState(false);
  const [showLandscapeSidebar, setShowLandscapeSidebar] = useState(true);
  const [showLandscapeControls, setShowLandscapeControls] = useState(true);
  const [currentEpisodeDetails, setCurrentEpisodeDetails] = useState(null);
  const [currentSeasonDetails, setCurrentSeasonDetails] = useState(null);
  const [playingEpisode, setPlayingEpisode] = useState({
    season_number: initialSeason,
    episode_number: initialEpisode,
  });
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [isSeasonListOpen, setIsSeasonListOpen] = useState(false);
  const [episodeFilter, setEpisodeFilter] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(isTV ? "episodes" : "more");
  const [nextCountdown, setNextCountdown] = useState(null);
  const [isAutoPlayCanceled, setIsAutoPlayCanceled] = useState(false);

  const revealLandscapeControls = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 1024) return;

    setShowLandscapeControls(true);
    if (landscapeTimerRef.current) {
      clearTimeout(landscapeTimerRef.current);
    }
    landscapeTimerRef.current = setTimeout(() => {
      setShowLandscapeControls(false);
    }, 3000);
  }, []);

  useEffect(() => {
    revealLandscapeControls();
    return () => {
      if (landscapeTimerRef.current) {
        clearTimeout(landscapeTimerRef.current);
      }
    };
  }, [
    revealLandscapeControls,
    playingEpisode.season_number,
    playingEpisode.episode_number,
    showLandscapeSidebar,
  ]);

  useEffect(() => {
    if (movie && isTV) {
      const updatedMovieData = {
        ...movie,
        mediaType: "tv",
        season: playingEpisode.season_number,
        episode: playingEpisode.episode_number,
        progress: 0,
      };
      if (addToHistory) {
        addToHistory(updatedMovieData);
      }
    }
  }, [playingEpisode.season_number, playingEpisode.episode_number, movie, isTV, addToHistory]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (videoContainerRef.current) {
        gsap.fromTo(
          videoContainerRef.current,
          { opacity: 0, scale: 0.98 },
          { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out", clearProps: "transform" }
        );
      }

      if (sidebarInnerRef.current) {
        gsap.fromTo(
          sidebarInnerRef.current.children,
          { opacity: 0, x: 24 },
          {
            opacity: 1,
            x: 0,
            duration: 0.4,
            stagger: 0.05,
            ease: "power2.out",
            delay: 0.08,
            clearProps: "all",
          }
        );
      }
    }, screenRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (seasonDropdownRef.current && !seasonDropdownRef.current.contains(e.target)) {
        setIsSeasonListOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    isTransitioningRef.current = false;
    nextCountdownRef.current = null;
    setIsAutoPlayCanceled(false);
    setNextCountdown(null);

    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }

    setIsSwitchingEpisode(true);
    const timer = setTimeout(() => {
      setIsSwitchingEpisode(false);
    }, 380);

    return () => clearTimeout(timer);
  }, [playingEpisode.season_number, playingEpisode.episode_number]);

  useEffect(() => {
    if (!JELLYFIN_HOST || !JELLYFIN_API_KEY || !movie.id) return;

    const controller = new AbortController();

    const fetchJellyfinMedia = async () => {
      setIsSearching(true);
      try {
        let finalId = null;
        const headers = {
          Authorization: `MediaBrowser Token="${JELLYFIN_API_KEY}"`,
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        };

        const searchQuery = encodeURIComponent(movie.name || movie.title);

        if (isTV) {
          let seriesId = jellyfinSeriesCacheRef.current.get(movie.id);
          if (seriesId === undefined) {
            const seriesRes = await fetch(
              `${JELLYFIN_HOST}/Items?IncludeItemTypes=Series&searchTerm=${searchQuery}`,
              { method: "GET", headers, signal: controller.signal }
            );
            if (!seriesRes.ok) throw new Error("Jellyfin Error");
            const seriesData = await seriesRes.json();
            seriesId = seriesData.Items?.[0]?.Id || null;
            jellyfinSeriesCacheRef.current.set(movie.id, seriesId);
          }

          if (seriesId) {
            const seasonCacheKey = `${seriesId}:${playingEpisode.season_number}`;
            let epItems = jellyfinSeasonCacheRef.current.get(seasonCacheKey);
            if (!epItems) {
              const epRes = await fetch(
                `${JELLYFIN_HOST}/Shows/${seriesId}/Episodes?Season=${playingEpisode.season_number}`,
                { method: "GET", headers, signal: controller.signal }
              );
              const epData = await epRes.json();
              epItems = epData.Items || [];
              jellyfinSeasonCacheRef.current.set(seasonCacheKey, epItems);
            }

            const correctEpisode = epItems.find(
              (ep) => ep.IndexNumber === playingEpisode.episode_number
            );
            if (correctEpisode) {
              finalId = correctEpisode.Id;
            }
          }
        } else {
          let movieId = jellyfinSeriesCacheRef.current.get(`movie:${movie.id}`);
          if (movieId === undefined) {
            const movieRes = await fetch(
              `${JELLYFIN_HOST}/Items?IncludeItemTypes=Movie&searchTerm=${searchQuery}`,
              { method: "GET", headers, signal: controller.signal }
            );
            const movieData = await movieRes.json();
            movieId = movieData.Items?.[0]?.Id || null;
            jellyfinSeriesCacheRef.current.set(`movie:${movie.id}`, movieId);
          }
          finalId = movieId;
        }

        if (!controller.signal.aborted) {
          setJellyfinSource(
            finalId
              ? `${JELLYFIN_HOST}/Videos/${finalId}/stream.mp4?Static=true&api_key=${JELLYFIN_API_KEY}`
              : null
          );
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          console.warn("Jellyfin unreachable or Unauthorized:", err);
          setJellyfinSource(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    };
    fetchJellyfinMedia();
    return () => controller.abort();
  }, [movie.id, movie.name, movie.title, isTV, playingEpisode.season_number, playingEpisode.episode_number]);

  const updatePlayingEpisode = useCallback(
    (season, episode) => {
      if (
        playingEpisode.season_number === season &&
        playingEpisode.episode_number === episode
      )
        return;
      setPlayingEpisode({ season_number: season, episode_number: episode });
      setSearchParams({ s: season, e: episode, slug: slug }, { replace: true });
    },
    [playingEpisode, setSearchParams, slug]
  );

  const handleEpisodeClick = useCallback(
    (episode) => {
      updatePlayingEpisode(episode.season_number, episode.combined_episode_number);
    },
    [updatePlayingEpisode]
  );

  useEffect(() => {
    if (currentSeasonDetails && currentSeasonDetails.episodes) {
      const episode = currentSeasonDetails.episodes.find(
        (ep) =>
          ep.season_number === playingEpisode.season_number &&
          ep.combined_episode_number === playingEpisode.episode_number
      );
      if (episode) {
        setCurrentEpisodeDetails(episode);
        const baseTitle = movie.title || movie.name;
        document.title = `${baseTitle} S${episode.season_number}E${episode.combined_episode_number} | MovieMania`;
      }
    }
  }, [currentSeasonDetails, playingEpisode, movie.title, movie.name]);

  const getCustomRange = useCallback((tvId, seasonNum, type) => {
    const showRanges = CUSTOM_EPISODE_RANGES[tvId?.toString()];
    if (showRanges && showRanges[type]) return showRanges[type][seasonNum];
    return undefined;
  }, []);

  const getCurrentSeasonMinEpisode = useCallback(
    (seasonNum) => {
      const customStart = getCustomRange(movie.id, seasonNum, "start");
      return customStart !== undefined ? customStart : 1;
    },
    [movie.id, getCustomRange]
  );

  const getCurrentSeasonMaxEpisode = useCallback(
    (seasonNum) => {
      const customEnd = getCustomRange(movie.id, seasonNum, "end");
      if (customEnd !== undefined) return customEnd;
      if (
        currentSeasonDetails?.season_number === seasonNum &&
        currentSeasonDetails?.episodes
      )
        return currentSeasonDetails.episodes.length;
      const seasonObj = seasons.find((s) => s.season_number === seasonNum);
      return seasonObj?.episode_count || 0;
    },
    [movie.id, currentSeasonDetails, seasons, getCustomRange]
  );

  const availableSeasons = useMemo(
    () =>
      seasons
        .filter((s) => s.season_number > 0)
        .sort((a, b) => a.season_number - b.season_number),
    [seasons]
  );

  const nextEpisode = useMemo(() => {
    if (!isTV) return null;
    const currentSeasonNum = playingEpisode.season_number;
    const currentEpisodeNum = playingEpisode.episode_number;
    const currentMaxEp = getCurrentSeasonMaxEpisode(currentSeasonNum);
    const idx = availableSeasons.findIndex((s) => s.season_number === currentSeasonNum);

    if (currentEpisodeNum < currentMaxEp)
      return { season_number: currentSeasonNum, episode_number: currentEpisodeNum + 1 };
    else if (idx !== -1 && idx < availableSeasons.length - 1) {
      const nextSeason = availableSeasons[idx + 1];
      return {
        season_number: nextSeason.season_number,
        episode_number: getCurrentSeasonMinEpisode(nextSeason.season_number),
      };
    }
    return null;
  }, [
    isTV,
    playingEpisode,
    getCurrentSeasonMaxEpisode,
    availableSeasons,
    getCurrentSeasonMinEpisode,
  ]);

  const handleNextEpisode = useCallback(() => {
    if (!playingEpisode || !isTV) return;
    isTransitioningRef.current = true;
    const currentSeasonNum = playingEpisode.season_number;
    const nextEpisodeNum = playingEpisode.episode_number + 1;
    const maxEpisodeInCurrentSeason = getCurrentSeasonMaxEpisode(currentSeasonNum);

    if (maxEpisodeInCurrentSeason && nextEpisodeNum <= maxEpisodeInCurrentSeason) {
      updatePlayingEpisode(currentSeasonNum, nextEpisodeNum);
    } else {
      const idx = availableSeasons.findIndex((s) => s.season_number === currentSeasonNum);
      const nextSeason = availableSeasons[idx + 1];
      if (nextSeason) {
        updatePlayingEpisode(
          nextSeason.season_number,
          getCurrentSeasonMinEpisode(nextSeason.season_number)
        );
        setSelectedSeason(nextSeason);
      }
    }
  }, [
    playingEpisode,
    isTV,
    updatePlayingEpisode,
    getCurrentSeasonMaxEpisode,
    getCurrentSeasonMinEpisode,
    availableSeasons,
  ]);

  const handlePreviousEpisode = useCallback(() => {
    if (!playingEpisode || !isTV) return;
    const currentSeasonNum = playingEpisode.season_number;
    const prevEpisodeNum = playingEpisode.episode_number - 1;
    const minEpisodeInCurrentSeason = getCurrentSeasonMinEpisode(currentSeasonNum);

    if (prevEpisodeNum >= minEpisodeInCurrentSeason) {
      updatePlayingEpisode(currentSeasonNum, prevEpisodeNum);
    } else {
      const idx = availableSeasons.findIndex((s) => s.season_number === currentSeasonNum);
      const previousSeason = availableSeasons[idx - 1];
      if (previousSeason) {
        const prevSeasonMax = getCurrentSeasonMaxEpisode(previousSeason.season_number);
        updatePlayingEpisode(previousSeason.season_number, prevSeasonMax || 1);
        setSelectedSeason(previousSeason);
      }
    }
  }, [
    playingEpisode,
    isTV,
    updatePlayingEpisode,
    getCurrentSeasonMinEpisode,
    getCurrentSeasonMaxEpisode,
    availableSeasons,
  ]);

  const handleSeasonSelect = useCallback((seasonDetails) => {
    setCurrentSeasonDetails(seasonDetails);
  }, []);

  const handleSeasonDropdownChange = useCallback(
    (season) => {
      if (selectedSeason?.season_number === season.season_number) {
        setIsSeasonListOpen(false);
        return;
      }
      setSelectedSeason(season);
      updatePlayingEpisode(
        season.season_number,
        getCurrentSeasonMinEpisode(season.season_number)
      );
      setIsSeasonListOpen(false);
    },
    [selectedSeason, getCurrentSeasonMinEpisode, updatePlayingEpisode]
  );

  useEffect(() => {
    if (availableSeasons.length > 0 && !selectedSeason) {
      const initialSeasonData =
        availableSeasons.find((s) => s.season_number === initialSeason) ||
        availableSeasons.find((s) => s.season_number === 1) ||
        availableSeasons[0];
      setSelectedSeason(initialSeasonData);
    }
  }, [availableSeasons, initialSeason, selectedSeason]);

  const getEmbedUrl = useCallback(() => {
    if (jellyfinSource) return jellyfinSource;
    const episodeNum = playingEpisode.episode_number || 1;
    const seasonNum = playingEpisode.season_number || 1;
    const links = CUSTOM_EMBED_LINKS[movie.id] || CUSTOM_EMBED_LINKS_2[movie.id];
    if (links) {
      if (typeof links === "object" && !Array.isArray(links)) {
        const seasonLinks = links[seasonNum];
        if (Array.isArray(seasonLinks) && seasonLinks.length > 0) {
          if (seasonLinks.length === 1 && seasonLinks[0].includes("videoseries"))
            return `${seasonLinks[0]}&index=${episodeNum}`;
          const linkIndex =
            episodeNum - (getCustomRange(movie.id, seasonNum, "start") || 1);
          if (linkIndex >= 0 && linkIndex < seasonLinks.length)
            return seasonLinks[linkIndex];
        }
      } else if (Array.isArray(links)) return links[episodeNum - 1] || links[0];
      else if (typeof links === "string") return links;
    }
    return isTV
      ? `https://vidly.pro/tv/${movie.id}/${seasonNum}/${episodeNum}`
      : `https://vidly.pro/movie/${movie.id}`;
  }, [jellyfinSource, movie.id, isTV, playingEpisode, getCustomRange]);

  const embedUrl = getEmbedUrl();
  const hasEpisodes = availableSeasons.length > 0 && isTV;
  const currentSeasonIndex = availableSeasons.findIndex(
    (s) => s.season_number === playingEpisode.season_number
  );
  const currentMaxEpisode = getCurrentSeasonMaxEpisode(playingEpisode.season_number);
  const currentMinEpisode = getCurrentSeasonMinEpisode(playingEpisode.season_number);
  const isLastEpisodeOfSeason = playingEpisode.episode_number >= currentMaxEpisode;
  const canSkipToNextEpisode = isLastEpisodeOfSeason
    ? currentSeasonIndex < availableSeasons.length - 1
    : playingEpisode.episode_number < currentMaxEpisode;
  const canSkipToPreviousEpisode =
    playingEpisode.episode_number > currentMinEpisode || currentSeasonIndex > 0;
  const episodeTitle = currentEpisodeDetails?.name || `Episode ${playingEpisode.episode_number}`;
  const isLoadingVideo = isSearching || isSwitchingEpisode;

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

  const isOverlayVisible = showLandscapeControls || isLoadingVideo;

  return (
    <div
      ref={screenRef}
      className="fixed inset-0 z-[1000] flex h-[100dvh] w-full flex-col overflow-hidden bg-black text-white max-lg:landscape:flex-row lg:flex-row"
      style={{ fontFamily: "'Poppins', system-ui, sans-serif" }}
    >
      <div
        onTouchStart={revealLandscapeControls}
        onClick={revealLandscapeControls}
        className="relative flex w-full flex-shrink-0 flex-col bg-[#060608] shadow-2xl transition-all duration-300 ease-out max-lg:landscape:h-full max-lg:landscape:min-w-0 max-lg:landscape:flex-1 max-lg:landscape:justify-center lg:h-full lg:min-w-0 lg:flex-1 lg:justify-between"
      >
        <header className="relative z-20 hidden items-center justify-between border-b border-white/[0.06] bg-black/60 px-6 py-3 backdrop-blur-xl lg:flex">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="group flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.05] px-4 py-1.5 text-xs font-semibold text-gray-200 transition hover:bg-white/[0.12] hover:text-white active:scale-95 cursor-pointer"
          >
            <ArrowLeft size={15} className="transition-transform group-hover:-translate-x-0.5" />
            <span>Back</span>
          </button>

          <div className="flex min-w-0 items-center gap-2.5 text-xs">
            <span className="truncate font-bold tracking-wide text-white">{title}</span>
            <span className="rounded-md border border-pink-500/30 bg-pink-500/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-pink-400">
              {isTV
                ? `S${playingEpisode.season_number} • E${playingEpisode.episode_number}`
                : "MOVIE"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {setIsBlurEnabled && (
              <button
                type="button"
                onClick={handleBlurToggleClick}
                title={isBlurEnabled ? "Disable Mature Blur" : "Enable Mature Blur"}
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 active:scale-95 cursor-pointer ${
                  isBlurEnabled
                    ? "border-white/[0.1] bg-white/[0.05] text-gray-300 hover:bg-white/[0.12]"
                    : "border-pink-500/40 bg-pink-500/20 text-pink-400 hover:bg-pink-500/30"
                }`}
              >
                {isBlurEnabled ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowLandscapeSidebar((p) => !p)}
              className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 cursor-pointer ${
                showLandscapeSidebar
                  ? "border-white/[0.1] bg-white/[0.05] text-neutral-200 hover:bg-white/[0.12]"
                  : "border-pink-500/40 bg-pink-600 text-white shadow-md shadow-pink-600/25"
              }`}
            >
              {showLandscapeSidebar ? (
                <>
                  <PanelRightClose size={14} /> Theater
                </>
              ) : (
                <>
                  <ListVideo size={14} /> {isTV ? "Episodes" : "Details"}
                </>
              )}
            </button>
          </div>
        </header>

        <header className="relative z-20 flex h-11 items-center justify-between border-b border-white/[0.06] bg-[#08080c] px-3 max-lg:landscape:hidden lg:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go Back"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-gray-200 transition hover:bg-white/[0.12] active:scale-95 cursor-pointer"
            >
              <ArrowLeft size={15} />
            </button>
            {isTV && (
              <span className="rounded-md border border-pink-500/30 bg-pink-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-pink-400">
                S{playingEpisode.season_number} • E{playingEpisode.episode_number}
              </span>
            )}
          </div>

          <div className="mx-2 min-w-0 flex-1 text-center">
            <p className="truncate text-xs font-semibold tracking-wide text-white sm:text-sm">
              {isTV ? episodeTitle : title}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {setIsBlurEnabled && (
              <button
                type="button"
                onClick={handleBlurToggleClick}
                aria-label="Toggle Blur"
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all active:scale-95 cursor-pointer ${
                  isBlurEnabled
                    ? "border-white/[0.08] bg-white/[0.05] text-gray-300"
                    : "border-pink-500/40 bg-pink-500/20 text-pink-400"
                }`}
              >
                {isBlurEnabled ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(-1)}
              title="Close Player"
              aria-label="Close Player"
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.05] text-white transition hover:bg-white/[0.12] active:scale-95 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </header>

        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-30 hidden items-center justify-between bg-gradient-to-b from-black/80 via-black/35 to-transparent px-3 py-2.5 transition-all duration-300 ease-out max-lg:landscape:flex lg:hidden ${
            isOverlayVisible ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"
          }`}
        >
          <div
            className={`flex items-center gap-2 ${
              isOverlayVisible ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Back"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition active:scale-95"
            >
              <ArrowLeft size={14} />
            </button>
            <span className="rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[10px] font-bold tracking-wider text-gray-200 backdrop-blur-md">
              {isTV
                ? `S${playingEpisode.season_number} • E${playingEpisode.episode_number}`
                : title}
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 ${
              isOverlayVisible ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            {setIsBlurEnabled && (
              <button
                type="button"
                onClick={handleBlurToggleClick}
                aria-label="Toggle Blur"
                className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition active:scale-95 ${
                  isBlurEnabled
                    ? "border-white/15 bg-black/60 text-gray-200"
                    : "border-pink-500/45 bg-pink-500/25 text-pink-300"
                }`}
              >
                {isBlurEnabled ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowLandscapeSidebar((p) => !p)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-wide backdrop-blur-md transition-all duration-200 active:scale-95 ${
                showLandscapeSidebar
                  ? "border-white/15 bg-black/60 text-white"
                  : "border-pink-500/50 bg-pink-600 text-white shadow-md shadow-pink-600/30"
              }`}
            >
              <ListVideo
                size={12}
                className={`transition-transform duration-300 ${
                  showLandscapeSidebar ? "rotate-0" : "rotate-180"
                }`}
              />
              <span>{showLandscapeSidebar ? "Full" : "Episodes"}</span>
            </button>
          </div>
        </div>

        <div
          ref={videoContainerRef}
          className="flex w-full items-center justify-center bg-black transition-all duration-300 max-lg:landscape:h-full max-lg:landscape:flex-1 lg:min-h-0 lg:flex-1 lg:bg-transparent lg:px-6 lg:py-4"
        >
          <div className="relative aspect-video max-h-full w-full max-w-full overflow-hidden bg-black transition-all duration-300 lg:rounded-2xl lg:border lg:border-white/10 lg:shadow-[0_0_50px_rgba(0,0,0,0.9)]">
            {isLoadingVideo ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-neutral-950 text-pink-500">
                <Loader2 className="animate-spin" size={28} />
                <span className="text-xs font-semibold tracking-wide text-neutral-300 sm:text-sm">
                  {isTV
                    ? `Loading S${playingEpisode.season_number}:E${playingEpisode.episode_number}...`
                    : "Loading Media..."}
                </span>
              </div>
            ) : jellyfinSource ? (
              <MediaPlayer
                ref={playerRef}
                key={`${playingEpisode.season_number}-${playingEpisode.episode_number}-${embedUrl}`}
                title={title}
                src={embedUrl}
                className="h-full w-full"
                autoPlay
                style={{ "--video-brand": "#db2777" }}
                onEnded={() => {
                  if (
                    isTV &&
                    nextEpisode &&
                    !isTransitioningRef.current &&
                    !isAutoPlayCanceled
                  ) {
                    handleNextEpisode();
                  }
                }}
                onTimeUpdate={() => {
                  if (
                    !playerRef.current ||
                    !isTV ||
                    !nextEpisode ||
                    isTransitioningRef.current
                  ) {
                    if (nextCountdownRef.current !== null) {
                      nextCountdownRef.current = null;
                      setNextCountdown(null);
                    }
                    return;
                  }

                  const currentTime = playerRef.current.currentTime || 0;
                  const duration = playerRef.current.duration || 0;
                  const timeLeft = duration - currentTime;

                  if (isAutoPlayCanceled) {
                    if (nextCountdownRef.current !== null) {
                      nextCountdownRef.current = null;
                      setNextCountdown(null);
                    }
                    return;
                  }

                  if (duration > 0 && timeLeft <= 12 && timeLeft > 0.5) {
                    const nextSec = Math.ceil(timeLeft);
                    if (nextCountdownRef.current !== nextSec) {
                      nextCountdownRef.current = nextSec;
                      setNextCountdown(nextSec);
                    }
                  } else if (timeLeft > 12 && nextCountdownRef.current !== null) {
                    nextCountdownRef.current = null;
                    setNextCountdown(null);
                  }

                  if (duration > 0 && timeLeft <= 0.5) {
                    nextCountdownRef.current = null;
                    setNextCountdown(null);
                    handleNextEpisode();
                  }
                }}
              >
                <MediaProvider />
                <DefaultVideoLayout icons={defaultLayoutIcons} />
              </MediaPlayer>
            ) : (
              <iframe
                ref={iframeRef}
                src={embedUrl}
                key={`${playingEpisode.season_number}-${playingEpisode.episode_number}-${embedUrl}`}
                title={title || "Video Player"}
                allowFullScreen
                allow="autoplay; encrypted-media"
                className="h-full w-full border-0"
              />
            )}

            <AutoPlayOverlay
              nextEpisode={nextEpisode}
              countdown={nextCountdown}
              onCancel={() => {
                setIsAutoPlayCanceled(true);
                nextCountdownRef.current = null;
                setNextCountdown(null);
              }}
              onPlayNow={() => {
                nextCountdownRef.current = null;
                setNextCountdown(null);
                handleNextEpisode();
              }}
            />
          </div>
        </div>

        <div className="hidden items-center justify-between border-t border-white/[0.06] bg-black/50 px-6 py-4 backdrop-blur-xl lg:flex">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-pink-500" />
            </span>
            <p className="truncate text-sm font-medium text-neutral-300">
              {isTV ? (
                <>
                  <span className="font-semibold text-white">{title}</span>
                  <span className="text-pink-500"> — </span>S:{" "}
                  {playingEpisode.season_number}, E:{" "}
                  {playingEpisode.episode_number}: "{episodeTitle}"
                </>
              ) : (
                <span className="font-semibold text-white">{title}</span>
              )}
            </p>
          </div>

          {hasEpisodes && (
            <div className="flex flex-shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handlePreviousEpisode}
                disabled={!canSkipToPreviousEpisode || isLoadingVideo}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  canSkipToPreviousEpisode && !isLoadingVideo
                    ? "border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800"
                    : "cursor-not-allowed border-neutral-900 bg-neutral-950 text-neutral-700"
                }`}
              >
                <SkipBack size={14} /> Prev Ep
              </button>
              <button
                type="button"
                onClick={handleNextEpisode}
                disabled={!canSkipToNextEpisode || isLoadingVideo}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  canSkipToNextEpisode && !isLoadingVideo
                    ? "border-pink-500/50 bg-pink-600 text-white hover:bg-pink-500"
                    : "cursor-not-allowed border-neutral-900 bg-neutral-950 text-neutral-700"
                }`}
              >
                Next Ep <SkipForward size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      <aside
        className={`flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#050507] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] max-lg:landscape:h-full max-lg:landscape:flex-initial max-lg:landscape:flex-shrink-0 lg:h-full lg:flex-initial lg:flex-shrink-0 ${
          showLandscapeSidebar
            ? "max-lg:landscape:w-[330px] max-lg:landscape:translate-x-0 max-lg:landscape:border-l max-lg:landscape:border-neutral-900 max-lg:landscape:opacity-100 max-lg:sm:landscape:w-[370px] lg:w-[420px] lg:translate-x-0 lg:border-l lg:border-neutral-900 lg:opacity-100 xl:w-[460px]"
            : "max-lg:landscape:pointer-events-none max-lg:landscape:w-0 max-lg:landscape:translate-x-full max-lg:landscape:border-l-0 max-lg:landscape:opacity-0 lg:pointer-events-none lg:w-0 lg:translate-x-full lg:border-l-0 lg:opacity-0"
        }`}
      >
        <div
          ref={sidebarInnerRef}
          className="flex h-full w-full flex-col overflow-hidden max-lg:landscape:w-[330px] max-lg:sm:landscape:w-[370px] lg:w-[420px] xl:w-[460px]"
        >
          <div className="flex-shrink-0 border-b border-neutral-900 px-4 pt-3 max-lg:landscape:px-3.5 max-lg:landscape:pt-2.5 lg:px-6 lg:pt-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="mt-1 truncate text-base font-bold leading-tight text-white sm:text-xl lg:text-2xl">
                  {title}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-neutral-400 sm:text-xs">
                  {releaseYear && <span>{releaseYear}</span>}
                  <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] font-bold text-pink-400">
                    {movie?.adult ? "18+" : isTV ? "TV-MA" : "PG-13"}
                  </span>
                  {isTV && availableSeasons.length > 0 && (
                    <span>
                      {availableSeasons.length}{" "}
                      {availableSeasons.length === 1 ? "Season" : "Seasons"}
                    </span>
                  )}
                </div>
              </div>

              {hasEpisodes && (
                <div className="flex flex-shrink-0 items-center gap-2 pt-1 lg:hidden">
                  <button
                    type="button"
                    onClick={handlePreviousEpisode}
                    disabled={!canSkipToPreviousEpisode || isLoadingVideo}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                      canSkipToPreviousEpisode && !isLoadingVideo
                        ? "border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800"
                        : "cursor-not-allowed border-neutral-900 bg-neutral-950 text-neutral-700"
                    }`}
                  >
                    <SkipBack size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextEpisode}
                    disabled={!canSkipToNextEpisode || isLoadingVideo}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                      canSkipToNextEpisode && !isLoadingVideo
                        ? "border-pink-500/50 bg-pink-600 text-white hover:bg-pink-500"
                        : "cursor-not-allowed border-neutral-900 bg-neutral-950 text-neutral-700"
                    }`}
                  >
                    <SkipForward size={14} />
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-center gap-6 border-t border-neutral-900">
              {hasEpisodes && (
                <button
                  type="button"
                  onClick={() => setActiveTab("episodes")}
                  className={`relative py-2 text-xs font-bold transition-colors sm:text-sm cursor-pointer ${
                    activeTab === "episodes"
                      ? "text-white"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  {activeTab === "episodes" && (
                    <span className="absolute inset-x-0 top-0 h-1 rounded-full bg-pink-600" />
                  )}
                  Episodes
                </button>
              )}
              {recommendations && recommendations.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("more")}
                  className={`relative py-2 text-xs font-bold transition-colors sm:text-sm cursor-pointer ${
                    activeTab === "more"
                      ? "text-white"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  {activeTab === "more" && (
                    <span className="absolute inset-x-0 top-0 h-1 rounded-full bg-pink-600" />
                  )}
                  More Like This
                </button>
              )}
            </div>

            {activeTab === "episodes" && hasEpisodes && (
              <div className="flex items-center justify-between gap-2 pb-2.5 pt-1">
                <div ref={seasonDropdownRef} className="relative z-40 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setIsSeasonListOpen((p) => !p)}
                    className="flex max-w-full items-center gap-2 rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 transition hover:bg-neutral-800 sm:text-sm cursor-pointer"
                  >
                    <span className="truncate">
                      {selectedSeason ? selectedSeason.name : "Season 1"}
                    </span>
                    <ChevronDown
                      size={15}
                      className={`flex-shrink-0 transition-transform duration-200 ${
                        isSeasonListOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isSeasonListOpen && (
                    <div className="absolute left-0 top-full z-50 mt-1.5 max-h-52 w-56 overflow-y-auto mm-scrollbar rounded-lg border border-neutral-800 bg-neutral-900 p-1 shadow-2xl">
                      {availableSeasons.map((season) => (
                        <button
                          type="button"
                          key={season.id}
                          onClick={() => handleSeasonDropdownChange(season)}
                          className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition-colors sm:text-sm cursor-pointer ${
                            selectedSeason?.id === season.id
                              ? "bg-pink-600 font-bold text-white"
                              : "text-neutral-300 hover:bg-neutral-800"
                          }`}
                        >
                          <span className="truncate">{season.name}</span>
                          {season.episode_count && (
                            <span className="ml-2 flex-shrink-0 text-xs opacity-75">
                              {season.episode_count}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-shrink-0 items-center justify-end">
                  {isSearchOpen ? (
                    <div className="flex items-center gap-1.5 rounded-md border border-pink-500/50 bg-neutral-900 px-2.5 py-1">
                      <Search size={13} className="text-pink-400" />
                      <input
                        type="text"
                        value={episodeFilter}
                        onChange={(e) => setEpisodeFilter(e.target.value)}
                        placeholder="Filter..."
                        autoFocus
                        className="w-24 bg-transparent text-xs text-white placeholder-neutral-500 outline-none sm:w-36"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setEpisodeFilter("");
                          setIsSearchOpen(false);
                        }}
                        className="text-neutral-400 hover:text-white cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsSearchOpen(true)}
                      className="flex items-center gap-1.5 rounded-md bg-neutral-900 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-800 cursor-pointer"
                    >
                      <Search size={13} /> Search
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div
            data-lenis-prevent
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain mm-scrollbar px-4 pb-20 pt-3 max-lg:landscape:px-3.5 max-lg:landscape:pb-10 lg:px-6 lg:pb-12"
          >
            {!isTV && movie?.overview && (
              <p className="mb-4 text-xs leading-relaxed text-neutral-300 sm:text-sm">
                {movie.overview}
              </p>
            )}

            {activeTab === "episodes" && hasEpisodes && (
              <MemoizedEpisodesList
                tvId={movie.id}
                seasons={seasons}
                onEpisodeClick={handleEpisodeClick}
                onSeasonSelect={handleSeasonSelect}
                currentPlayingSeasonNumber={playingEpisode.season_number}
                currentPlayingEpisodeNumber={playingEpisode.episode_number}
                selectedSeason={selectedSeason}
                episodeFilter={episodeFilter}
                isBlurEnabled={isBlurEnabled}
                movie={movie}
              />
            )}

            {activeTab === "more" && recommendations && recommendations.length > 0 && (
              <RelatedContent recommendations={recommendations} />
            )}
          </div>
        </div>
      </aside>

      {showAgePrompt && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => setShowAgePrompt(false)}
          />
          <div className="animate-fade-in-up relative w-full max-w-sm rounded-2xl border border-white/10 bg-[#111] p-6 text-center shadow-[0_0_40px_rgba(0,0,0,0.5)] md:p-8">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 text-red-500">
              <Eye size={28} />
            </div>
            <h3 className="mb-2 text-xl font-bold tracking-wide text-white">
              Age Verification
            </h3>
            <p className="mb-7 text-[13px] leading-relaxed text-gray-400 md:text-sm">
              This content may contain mature themes. Are you 18 years of age or older?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowAgePrompt(false)}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 cursor-pointer"
              >
                No, Go Back
              </button>
              <button
                onClick={handleConfirmAge}
                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition-colors hover:bg-red-700 cursor-pointer"
              >
                Yes, I am 18+
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const RedirectHome = () => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/", { replace: true });
  }, [navigate]);
  return null;
};

const DedicatedPlayerScreen = (props) => {
  if (!props.movie) return <RedirectHome />;
  return <PlayerScreenInner {...props} />;
};

export default DedicatedPlayerScreen;
