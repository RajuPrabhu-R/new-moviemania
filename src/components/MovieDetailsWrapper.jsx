import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import MovieDetails from "./MovieDetails";
import { fetchMediaDetails } from "../api/tmdb";

export const MovieDetailsWrapper = ({
  toggleMyList,
  isInMyList,
  isBlurEnabled,
  setIsBlurEnabled,
}) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();

  const rawType = searchParams.get("type");
  const type = rawType === "tv" || rawType === "movie" ? rawType : "movie";

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const data = await fetchMediaDetails(type, id, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setMovie(data && data.id ? { ...data, media_type: type } : null);
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error("Failed to fetch movie details:", error);
          setMovie(null);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      controller.abort();
    };
  }, [id, type]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[1000] bg-[#050507] flex flex-col gap-3 items-center justify-center">
        <Loader2 size={44} className="animate-spin text-pink-500" />
        <h2 className="text-xs font-medium uppercase tracking-[0.25em] text-gray-400">
          Loading Details
        </h2>
      </div>
    );
  }

  return movie ? (
    <div className="h-[100dvh] bg-[#050507] w-full">
      <MovieDetails
        movie={movie}
        onClose={() => navigate(-1)}
        toggleMyList={toggleMyList}
        isInMyList={isInMyList}
        isBlurEnabled={isBlurEnabled}
        setIsBlurEnabled={setIsBlurEnabled}
      />
    </div>
  ) : (
    <div className="fixed inset-0 z-[1000] bg-[#050507] flex flex-col gap-3 items-center justify-center text-white">
      <p className="text-gray-300">Details not found.</p>
      <Link to="/" className="text-pink-500 hover:text-pink-400 underline text-sm">
        Go Home
      </Link>
    </div>
  );
};
