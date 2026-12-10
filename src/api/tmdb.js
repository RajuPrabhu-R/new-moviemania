export const BASE_URL = "https://api.themoviedb.org/3";
export const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

export const fetchMovies = async (endpoint) => {
  try {
    const separator = endpoint.includes("?") ? "&" : "?";
    const res = await fetch(`${BASE_URL}${endpoint}${separator}api_key=${API_KEY}`);
    const data = await res.json();
    return data.results || [];
  } catch (error) {
    console.error("Fetch Error:", error);
    return [];
  }
};
