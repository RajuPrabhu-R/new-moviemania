import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { db } from "./firebase";
import { doc, onSnapshot, setDoc, getDoc } from "firebase/firestore";
import { useAuth } from "./AuthContext";

const UserDataContext = createContext();

export const useUserData = () => useContext(UserDataContext);

const getMediaType = (movie) =>
  movie?.mediaType || movie?.media_type || (movie?.first_air_date ? "tv" : "movie");

const getItemKey = (id, mediaType) => `${id}:${mediaType || ""}`;

// Strips heavy TMDB fields and converts undefined to null so Firestore writes stay lightweight
const sanitizeForFirestore = (movie) => ({
  id: movie.id,
  title: movie.title || null,
  name: movie.name || null,
  poster_path: movie.poster_path || null,
  backdrop_path: movie.backdrop_path || null,
  mediaType: getMediaType(movie),
  vote_average: movie.vote_average ?? 0,
  release_date: movie.release_date || null,
  first_air_date: movie.first_air_date || null,
  adult: Boolean(movie.adult),
  ...(movie.lastPlayedSeason !== undefined && {
    lastPlayedSeason: movie.lastPlayedSeason,
  }),
  ...(movie.lastPlayedEpisode !== undefined && {
    lastPlayedEpisode: movie.lastPlayedEpisode,
  }),
  ...(movie.watchedAt !== undefined && { watchedAt: movie.watchedAt }),
});

export const UserDataProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [myList, setMyList] = useState([]);
  const [watchHistory, setWatchHistory] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  const myListRef = useRef([]);
  const watchHistoryRef = useRef([]);
  const isDataLoadedRef = useRef(false);
  const lastHistoryWriteRef = useRef({ key: null, time: 0 });

  useEffect(() => {
    myListRef.current = myList;
  }, [myList]);

  useEffect(() => {
    watchHistoryRef.current = watchHistory;
  }, [watchHistory]);

  useEffect(() => {
    isDataLoadedRef.current = isDataLoaded;
  }, [isDataLoaded]);

  useEffect(() => {
    if (!currentUser) {
      setMyList([]);
      setWatchHistory([]);
      setIsDataLoaded(false);
      return;
    }

    const userRef = doc(db, "users", currentUser.uid);

    const unsubscribe = onSnapshot(
      userRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setMyList(Array.isArray(data.myList) ? data.myList : []);
          setWatchHistory(
            Array.isArray(data.watchHistory) ? data.watchHistory : []
          );
          setIsDataLoaded(true);
        } else if (!docSnap.metadata.fromCache) {
          setMyList([]);
          setWatchHistory([]);
          setIsDataLoaded(true);
        }
      },
      (err) => {
        console.error("Firestore onSnapshot error:", err);
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  const myListKeySet = useMemo(() => {
    const set = new Set();
    for (const item of myList) {
      const type = item.mediaType || item.media_type;
      set.add(getItemKey(item.id, type));
      set.add(String(item.id));
    }
    return set;
  }, [myList]);

  const isInMyList = useCallback(
    (id, mediaType) => {
      if (!mediaType) return myListKeySet.has(String(id));
      return myListKeySet.has(getItemKey(id, mediaType));
    },
    [myListKeySet]
  );

  const toggleMyList = useCallback(
    async (movie) => {
      if (!currentUser) return alert("Please sign in to save to your list!");
      if (!movie || !movie.id) return;

      const previousList = myListRef.current;
      const targetType = getMediaType(movie);

      const getLatestList = async (userRef) => {
        if (isDataLoadedRef.current) return previousList;
        const snap = await getDoc(userRef);
        return snap.exists() && Array.isArray(snap.data().myList)
          ? snap.data().myList
          : previousList;
      };

      try {
        const userRef = doc(db, "users", currentUser.uid);
        const latestList = await getLatestList(userRef);

        const isSaved = latestList.some(
          (item) =>
            item.id === movie.id &&
            (item.mediaType || item.media_type) === targetType
        );

        const cleanMovie = sanitizeForFirestore({
          ...movie,
          mediaType: targetType,
        });

        const updatedList = isSaved
          ? latestList.filter(
              (item) =>
                !(
                  item.id === movie.id &&
                  (item.mediaType || item.media_type) === targetType
                )
            )
          : [cleanMovie, ...latestList];

        // Optimistic UI update
        myListRef.current = updatedList;
        setMyList(updatedList);

        await setDoc(userRef, { myList: updatedList }, { merge: true });
      } catch (err) {
        myListRef.current = previousList;
        setMyList(previousList);
        console.error("Error in toggleMyList:", err);
        alert("Failed to update My List. Check console or Firestore rules.");
      }
    },
    [currentUser]
  );

  const addToHistory = useCallback(
    async (movie) => {
      if (!currentUser || !movie || !movie.id) return;

      const targetType = getMediaType(movie);
      const previousHistory = watchHistoryRef.current;

      const existingItem = previousHistory.find(
        (item) =>
          item.id === movie.id &&
          (item.mediaType || item.media_type) === targetType
      );

      const seasonToSave =
        movie.season ??
        movie.lastPlayedSeason ??
        (existingItem ? existingItem.lastPlayedSeason : 1);
      const episodeToSave =
        movie.episode ??
        movie.lastPlayedEpisode ??
        (existingItem ? existingItem.lastPlayedEpisode : 1);

      const dedupeKey = `${movie.id}:${targetType}:${seasonToSave}:${episodeToSave}`;
      const now = Date.now();
      if (
        lastHistoryWriteRef.current.key === dedupeKey &&
        now - lastHistoryWriteRef.current.time < 2500
      ) {
        return;
      }
      lastHistoryWriteRef.current = { key: dedupeKey, time: now };

      try {
        const userRef = doc(db, "users", currentUser.uid);
        let currentHistory = previousHistory;

        if (!isDataLoadedRef.current) {
          const snap = await getDoc(userRef);
          currentHistory =
            snap.exists() && Array.isArray(snap.data().watchHistory)
              ? snap.data().watchHistory
              : [];
        }

        const movieToSave = sanitizeForFirestore({
          ...movie,
          mediaType: targetType,
          lastPlayedSeason: seasonToSave,
          lastPlayedEpisode: episodeToSave,
          watchedAt: now,
        });

        const filteredHistory = currentHistory.filter(
          (item) =>
            !(
              item.id === movie.id &&
              (item.mediaType || item.media_type) === targetType
            )
        );
        const updatedHistory = [movieToSave, ...filteredHistory].slice(0, 50);

        watchHistoryRef.current = updatedHistory;
        setWatchHistory(updatedHistory);

        await setDoc(userRef, { watchHistory: updatedHistory }, { merge: true });
      } catch (err) {
        console.error("Error in addToHistory:", err);
      }
    },
    [currentUser]
  );

  const removeFromHistory = useCallback(
    async (id, mediaType) => {
      if (!currentUser) return;
      const previousHistory = watchHistoryRef.current;
      try {
        const userRef = doc(db, "users", currentUser.uid);
        let currentHistory = previousHistory;
        if (!isDataLoadedRef.current) {
          const snap = await getDoc(userRef);
          currentHistory =
            snap.exists() && Array.isArray(snap.data().watchHistory)
              ? snap.data().watchHistory
              : previousHistory;
        }

        const updatedHistory = currentHistory.filter(
          (item) =>
            !(
              item.id === id &&
              (!mediaType || (item.mediaType || item.media_type) === mediaType)
            )
        );
        watchHistoryRef.current = updatedHistory;
        setWatchHistory(updatedHistory);
        await setDoc(userRef, { watchHistory: updatedHistory }, { merge: true });
      } catch (err) {
        watchHistoryRef.current = previousHistory;
        setWatchHistory(previousHistory);
        console.error("Error in removeFromHistory:", err);
      }
    },
    [currentUser]
  );

  const removeMultipleFromHistory = useCallback(
    async (moviesToRemove) => {
      if (!currentUser) return;
      const previousHistory = watchHistoryRef.current;
      try {
        const userRef = doc(db, "users", currentUser.uid);
        let currentHistory = previousHistory;
        if (!isDataLoadedRef.current) {
          const snap = await getDoc(userRef);
          currentHistory =
            snap.exists() && Array.isArray(snap.data().watchHistory)
              ? snap.data().watchHistory
              : previousHistory;
        }

        const updatedHistory = currentHistory.filter(
          (historyItem) =>
            !moviesToRemove.some(
              (itemToRemove) =>
                itemToRemove.id === historyItem.id &&
                (!itemToRemove.mediaType ||
                  (itemToRemove.mediaType || itemToRemove.media_type) ===
                    (historyItem.mediaType || historyItem.media_type))
            )
        );
        watchHistoryRef.current = updatedHistory;
        setWatchHistory(updatedHistory);
        await setDoc(userRef, { watchHistory: updatedHistory }, { merge: true });
      } catch (err) {
        watchHistoryRef.current = previousHistory;
        setWatchHistory(previousHistory);
        console.error("Error in removeMultipleFromHistory:", err);
      }
    },
    [currentUser]
  );

  const removeMultipleFromList = useCallback(
    async (moviesToRemove) => {
      if (!currentUser) return;
      const previousList = myListRef.current;
      try {
        const userRef = doc(db, "users", currentUser.uid);
        let latestList = previousList;
        if (!isDataLoadedRef.current) {
          const snap = await getDoc(userRef);
          latestList =
            snap.exists() && Array.isArray(snap.data().myList)
              ? snap.data().myList
              : previousList;
        }

        const updatedList = latestList.filter(
          (listItem) =>
            !moviesToRemove.some(
              (itemToRemove) =>
                itemToRemove.id === listItem.id &&
                (!itemToRemove.mediaType ||
                  (itemToRemove.mediaType || itemToRemove.media_type) ===
                    (listItem.mediaType || listItem.media_type))
            )
        );
        myListRef.current = updatedList;
        setMyList(updatedList);
        await setDoc(userRef, { myList: updatedList }, { merge: true });
      } catch (err) {
        myListRef.current = previousList;
        setMyList(previousList);
        console.error("Error in removeMultipleFromList:", err);
      }
    },
    [currentUser]
  );

  const clearHistory = useCallback(async () => {
    if (!currentUser) return;
    const previousHistory = watchHistoryRef.current;
    try {
      watchHistoryRef.current = [];
      setWatchHistory([]);
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(userRef, { watchHistory: [] }, { merge: true });
    } catch (err) {
      watchHistoryRef.current = previousHistory;
      setWatchHistory(previousHistory);
      console.error("Error in clearHistory:", err);
    }
  }, [currentUser]);

  const clearMyList = useCallback(async () => {
    if (!currentUser) return;
    const previousList = myListRef.current;
    try {
      myListRef.current = [];
      setMyList([]);
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(userRef, { myList: [] }, { merge: true });
    } catch (err) {
      myListRef.current = previousList;
      setMyList(previousList);
      console.error("Error in clearMyList:", err);
    }
  }, [currentUser]);

  const loading = Boolean(currentUser) && !isDataLoaded;

  const value = useMemo(
    () => ({
      myList,
      watchHistory,
      isDataLoaded,
      loading,
      toggleMyList,
      isInMyList,
      addToHistory,
      removeFromHistory,
      removeMultipleFromHistory,
      removeMultipleFromList,
      clearHistory,
      clearMyList,
    }),
    [
      myList,
      watchHistory,
      isDataLoaded,
      loading,
      toggleMyList,
      isInMyList,
      addToHistory,
      removeFromHistory,
      removeMultipleFromHistory,
      removeMultipleFromList,
      clearHistory,
      clearMyList,
    ]
  );

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
};
