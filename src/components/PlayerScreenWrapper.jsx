import React, { useEffect, useState, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import DedicatedPlayerScreen from "./DedicatedPlayerScreen";
import { StatusBar } from "@capacitor/status-bar";
import { ScreenOrientation } from "@capacitor/screen-orientation";
import { KeepAwake } from "@capacitor-community/keep-awake";
import { Capacitor } from "@capacitor/core";
import { fetchMediaDetails } from "../api/tmdb";
import { useUserData } from "../UserDataContext";

export const PlayerScreenWrapper = ({ isBlurEnabled, setIsBlurEnabled }) => {
  const { id, mediaType } = useParams();
  const [searchParams] = useSearchParams();
  const [movieData, setMovieData] = useState(null);
  const [loading, setLoading] = useState(true);
  const currentSeason = parseInt(searchParams.get("s"), 10) || 1;
  const currentEpisode = parseInt(searchParams.get("e"), 10) || 1;

  const { addToHistory } = useUserData();
  const addToHistoryRef = useRef(addToHistory);
  useEffect(() => {
    addToHistoryRef.current = addToHistory;
  }, [addToHistory]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const setupPlayer = async () => {
      try {
        await ScreenOrientation.lock({ orientation: "landscape" });
        await StatusBar.hide();
        await KeepAwake.keepAwake();
      } catch (error) {
        console.error("Player setup error:", error);
      }
    };

    const cleanupPlayer = async () => {
      try {
        await ScreenOrientation.lock({ orientation: "portrait" });
        await StatusBar.show();
        await KeepAwake.allowSleep();
      } catch (error) {
        console.error("Player cleanup error:", error);
      }
    };

    setupPlayer();
    return () => {
      cleanupPlayer();
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    const fetchDetails = async () => {
      setLoading(true);
      try {
        const data = await fetchMediaDetails(mediaType, id, {
          signal: controller.signal,
        });
        if (!data || data.success === false) throw new Error("Content not found");

        if (!controller.signal.aborted) {
          setMovieData({ ...data, media_type: mediaType });
          addToHistoryRef.current?.({
            ...data,
            mediaType,
            lastPlayedSeason: currentSeason,
            lastPlayedEpisode: currentEpisode,
          });
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error("Failed to fetch player content:", error);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchDetails();
    return () => {
      controller.abort();
    };
  }, [id, mediaType, currentSeason, currentEpisode]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[1000] bg-[#050507] flex flex-col gap-3 items-center justify-center">
        <Loader2 size={42} className="animate-spin text-pink-500" />
        <h2 className="text-xs font-medium uppercase tracking-[0.25em] text-gray-400 animate-pulse">
          Preparing Stream
        </h2>
      </div>
    );
  }

  return movieData ? (
    <div className="h-[100dvh] bg-[#000] w-full">
      <DedicatedPlayerScreen
        movie={movieData}
        initialPlayingEpisode={
          mediaType === "tv"
            ? { season_number: currentSeason, episode_number: currentEpisode }
            : null
        }
        isTV={mediaType === "tv"}
        isBlurEnabled={isBlurEnabled}
        setIsBlurEnabled={setIsBlurEnabled}
        recommendations={
          movieData.recommendations?.results || movieData.similar?.results || []
        }
      />
    </div>
  ) : (
    <div className="fixed inset-0 z-[1000] bg-[#050507] text-white flex items-center justify-center flex-col gap-4">
      <p className="text-gray-300">Content not found.</p>
      <Link to="/" className="text-pink-500 hover:text-pink-400 underline text-sm">
        Go Home
      </Link>
    </div>
  );
};
