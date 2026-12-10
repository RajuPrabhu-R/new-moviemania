import React, { useEffect, useState } from "react";
import { Routes, Route, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import MovieDetails from "./MovieDetails";
import { API_KEY, BASE_URL } from "../api/tmdb";


export const MovieDetailsWrapper = ({toggleMyList, isInMyList, isBlurEnabled, setIsBlurEnabled}) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  // FIX: coerce to valid type — prevents bad API calls when param is missing/wrong
  const rawType = searchParams.get("type");
  const type = rawType === "tv" || rawType === "movie" ? rawType : "movie";

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${BASE_URL}/${type}/${id}?append_to_response=videos,credits,similar&api_key=${API_KEY}&include_adult=true`
        );
        const data = await res.json();
        if (!cancelled) setMovie(data);
      } catch (error) {
        console.error("Failed to fetch movie details:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDetail();
    // FIX: cancel stale requests on re-render
    return () => { cancelled = true; };
  }, [id, type]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[1000] bg-[#000] flex flex-col items-center justify-center">
        <Loader2 size={48} className="animate-spin text-pink-600" />
         <h2 className="text-white animate-fade-in">Loading...</h2>
      </div>
    );
  }

  return movie ? (
    <div className="h-[100dvh] bg-[#000] w-full">
      <MovieDetails movie={movie} onClose={() => navigate(-1)} toggleMyList={toggleMyList} isInMyList={isInMyList} isBlurEnabled={isBlurEnabled} setIsBlurEnabled={setIsBlurEnabled}/>
    </div>
  ) : (
    <div className="fixed inset-0 z-[1000] bg-black flex items-center justify-center text-white">
      Details not found.{" "}
      <a href="/" className="ml-2 text-pink-500 underline">
        Go Home
      </a>
    </div>
  );
};