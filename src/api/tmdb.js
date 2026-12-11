export const BASE_URL = "https://api.themoviedb.org/3";
export const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

export const SHOWS_REQUIRING_EPISODE_MERGE = [17572, 17463, 1877];

const DEFAULT_TTL = 10 * 60 * 1000; // 10 minutes
const DETAIL_TTL = 20 * 60 * 1000; // 20 minutes
const MAX_CACHE_ENTRIES = 350;

const responseCache = new Map();
const pendingRequests = new Map();

const setCacheEntry = (key, data, ttl = DEFAULT_TTL) => {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) {
      responseCache.delete(oldestKey);
    }
  }
  responseCache.set(key, {
    data,
    expiresAt: Date.now() + ttl,
  });
};

export const getCachedEntry = (key) => {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  // Refresh LRU order
  responseCache.delete(key);
  responseCache.set(key, entry);
  return entry.data;
};

const buildUrl = (endpoint, includeAdult = true) => {
  const cleanEndpoint = endpoint.startsWith("http")
    ? endpoint
    : `${BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const url = new URL(cleanEndpoint);
  if (!url.searchParams.has("api_key") && API_KEY) {
    url.searchParams.set("api_key", API_KEY);
  }
  if (includeAdult && !url.searchParams.has("include_adult")) {
    url.searchParams.set("include_adult", "true");
  }
  return url.toString();
};

const waitWithSignal = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });

const raceWithAbort = (promise, signal) => {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(new DOMException("Aborted", "AbortError"));
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (val) => {
        signal.removeEventListener("abort", onAbort);
        resolve(val);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      }
    );
  });
};

const fetchJsonWithRetry = async (url, { timeoutMs = 10000, retries = 1 } = {}) => {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        if ((res.status === 429 || res.status >= 500) && attempt < retries) {
          await waitWithSignal(350 * (attempt + 1));
          continue;
        }
        const err = new Error(`TMDB HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }

      return await res.json();
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err;
      if (attempt < retries && err.name !== "AbortError") {
        await waitWithSignal(300 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
};

/**
 * Unified cached & deduplicated TMDB fetcher.
 */
export const tmdbFetch = async (
  endpoint,
  {
    signal,
    ttl = DEFAULT_TTL,
    timeoutMs = 10000,
    retries = 1,
    bypassCache = false,
    includeAdult = true,
  } = {}
) => {
  const url = buildUrl(endpoint, includeAdult);

  if (!bypassCache) {
    const cached = getCachedEntry(url);
    if (cached) return cached;
  }

  let sharedPromise = pendingRequests.get(url);
  if (!sharedPromise) {
    sharedPromise = fetchJsonWithRetry(url, { timeoutMs, retries })
      .then((data) => {
        if (data && data.success !== false) {
          setCacheEntry(url, data, ttl);
        }
        return data;
      })
      .finally(() => {
        pendingRequests.delete(url);
      });
    pendingRequests.set(url, sharedPromise);
  }

  return raceWithAbort(sharedPromise, signal);
};

export const fetchMovies = async (endpoint, options = {}) => {
  try {
    const data = await tmdbFetch(endpoint, options);
    return data?.results || [];
  } catch (error) {
    if (error?.name !== "AbortError") {
      console.error("Fetch Error:", error);
    }
    return [];
  }
};

export const getMediaDetailsEndpoint = (type, id) => {
  const safeType = type === "tv" ? "tv" : "movie";
  return `/${safeType}/${id}?append_to_response=credits,images,seasons,recommendations,similar,videos`;
};

export const fetchMediaDetails = async (type, id, options = {}) => {
  if (!id) return null;
  const endpoint = getMediaDetailsEndpoint(type, id);
  return tmdbFetch(endpoint, { ttl: DETAIL_TTL, ...options });
};

export const prefetchMediaDetails = (type, id) => {
  if (!id) return;
  const endpoint = getMediaDetailsEndpoint(type, id);
  const url = buildUrl(endpoint, true);
  if (getCachedEntry(url) || pendingRequests.has(url)) return;
  tmdbFetch(endpoint, { ttl: DETAIL_TTL, retries: 0 }).catch(() => {});
};

export const fetchSeasonEpisodes = async (tvId, seasonNumber, options = {}) => {
  if (!tvId || seasonNumber === undefined || seasonNumber === null) return null;
  return tmdbFetch(`/tv/${tvId}/season/${seasonNumber}`, {
    ttl: DETAIL_TTL,
    ...options,
  });
};

export const prefetchSeasonEpisodes = (tvId, seasonNumber) => {
  if (!tvId || seasonNumber === undefined || seasonNumber === null) return;
  const endpoint = `/tv/${tvId}/season/${seasonNumber}`;
  const url = buildUrl(endpoint, true);
  if (getCachedEntry(url) || pendingRequests.has(url)) return;
  tmdbFetch(endpoint, { ttl: DETAIL_TTL, retries: 0 }).catch(() => {});
};

/**
 * Formats raw TMDB episodes and handles double-episode merging for specific shows.
 */
export const formatSeasonEpisodes = (tvId, rawEpisodes = []) => {
  const numericId = Number(tvId);
  if (SHOWS_REQUIRING_EPISODE_MERGE.includes(numericId)) {
    const combinedEpisodes = [];
    for (let i = 0; i < rawEpisodes.length; i += 2) {
      const ep1 = rawEpisodes[i];
      const ep2 = rawEpisodes[i + 1];
      if (!ep2) {
        combinedEpisodes.push({
          ...ep1,
          combined_episode_number: Math.floor(i / 2) + 1,
        });
        continue;
      }
      combinedEpisodes.push({
        ...ep1,
        id: `${ep1.id}-${ep2.id}`,
        combined_episode_number: Math.floor(i / 2) + 1,
        name: `${ep1.name} / ${ep2.name}`,
        overview: ep1.overview || ep2.overview,
        runtime: (ep1.runtime || 11) + (ep2.runtime || 11),
        segments: [ep1, ep2],
      });
    }
    return combinedEpisodes;
  }

  return rawEpisodes.map((ep) => ({
    ...ep,
    combined_episode_number: ep.episode_number,
  }));
};

/**
 * Runs async task factories with bounded concurrency to prevent network queue saturation.
 */
export const runWithConcurrency = async (taskFactories, concurrency = 6) => {
  const results = new Array(taskFactories.length);
  let nextIndex = 0;

  const worker = async () => {
    while (nextIndex < taskFactories.length) {
      const current = nextIndex++;
      try {
        results[current] = await taskFactories[current]();
      } catch {
        results[current] = null;
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(concurrency, taskFactories.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
};

/**
 * Preloads an image URL into the browser cache without blocking.
 */
const preloadedImageUrls = new Set();
export const preloadImage = (src) => {
  if (!src || typeof Image === "undefined" || preloadedImageUrls.has(src)) return;
  preloadedImageUrls.add(src);
  if (preloadedImageUrls.size > 200) {
    const first = preloadedImageUrls.values().next().value;
    preloadedImageUrls.delete(first);
  }
  const img = new Image();
  img.decoding = "async";
  img.src = src;
};
