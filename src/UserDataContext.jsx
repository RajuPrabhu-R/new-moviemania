import React, { createContext, useContext, useState, useEffect } from "react";
import { db } from "./firebase";
import { doc, onSnapshot, setDoc, getDoc } from "firebase/firestore";
import { useAuth } from "./AuthContext";

const UserDataContext = createContext();

export const useUserData = () => useContext(UserDataContext);

// Strips heavy TMDB fields and converts undefined to null so Firestore writes stay lightweight and error-free
const sanitizeForFirestore = (movie) => {
  return {
    id: movie.id,
    title: movie.title || null,
    name: movie.name || null,
    poster_path: movie.poster_path || null,
    backdrop_path: movie.backdrop_path || null,
    mediaType:
      movie.mediaType || movie.media_type || (movie.first_air_date ? "tv" : "movie"),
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
  };
};

export const UserDataProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [myList, setMyList] = useState([]);
  const [watchHistory, setWatchHistory] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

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

  const toggleMyList = async (movie) => {
    if (!currentUser) return alert("Please sign in to save to your list!");
    if (!movie || !movie.id) return;

    try {
      const userRef = doc(db, "users", currentUser.uid);
      const snap = await getDoc(userRef);
      const latestList =
        snap.exists() && Array.isArray(snap.data().myList)
          ? snap.data().myList
          : myList;

      const targetType =
        movie.mediaType ||
        movie.media_type ||
        (movie.first_air_date ? "tv" : "movie");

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

      await setDoc(userRef, { myList: updatedList }, { merge: true });
    } catch (err) {
      console.error("Error in toggleMyList:", err);
      alert("Failed to update My List. Check console or Firestore rules.");
    }
  };

  const isInMyList = (id, mediaType) => {
    return myList.some(
      (item) =>
        item.id === id &&
        (!mediaType || (item.mediaType || item.media_type) === mediaType)
    );
  };

  const addToHistory = async (movie) => {
    if (!currentUser || !movie || !movie.id) return;

    try {
      const userRef = doc(db, "users", currentUser.uid);
      const snap = await getDoc(userRef);
      const currentHistory =
        snap.exists() && Array.isArray(snap.data().watchHistory)
          ? snap.data().watchHistory
          : [];

      const targetType =
        movie.mediaType ||
        movie.media_type ||
        (movie.first_air_date ? "tv" : "movie");

      const existingItem = currentHistory.find(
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

      const movieToSave = sanitizeForFirestore({
        ...movie,
        mediaType: targetType,
        lastPlayedSeason: seasonToSave,
        lastPlayedEpisode: episodeToSave,
        watchedAt: Date.now(),
      });

      const filteredHistory = currentHistory.filter(
        (item) =>
          !(
            item.id === movie.id &&
            (item.mediaType || item.media_type) === targetType
          )
      );
      const updatedHistory = [movieToSave, ...filteredHistory].slice(0, 50);

      await setDoc(userRef, { watchHistory: updatedHistory }, { merge: true });
    } catch (err) {
      console.error("Error in addToHistory:", err);
    }
  };

  const removeFromHistory = async (id, mediaType) => {
    if (!currentUser) return;
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const snap = await getDoc(userRef);
      const currentHistory =
        snap.exists() && Array.isArray(snap.data().watchHistory)
          ? snap.data().watchHistory
          : watchHistory;

      const updatedHistory = currentHistory.filter(
        (item) =>
          !(
            item.id === id &&
            (!mediaType || (item.mediaType || item.media_type) === mediaType)
          )
      );
      await setDoc(userRef, { watchHistory: updatedHistory }, { merge: true });
    } catch (err) {
      console.error("Error in removeFromHistory:", err);
    }
  };

  const removeMultipleFromHistory = async (moviesToRemove) => {
    if (!currentUser) return;
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const snap = await getDoc(userRef);
      const currentHistory =
        snap.exists() && Array.isArray(snap.data().watchHistory)
          ? snap.data().watchHistory
          : watchHistory;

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
      await setDoc(userRef, { watchHistory: updatedHistory }, { merge: true });
    } catch (err) {
      console.error("Error in removeMultipleFromHistory:", err);
    }
  };

  const removeMultipleFromList = async (moviesToRemove) => {
    if (!currentUser) return;
    try {
      const userRef = doc(db, "users", currentUser.uid);
      const snap = await getDoc(userRef);
      const latestList =
        snap.exists() && Array.isArray(snap.data().myList)
          ? snap.data().myList
          : myList;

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
      await setDoc(userRef, { myList: updatedList }, { merge: true });
    } catch (err) {
      console.error("Error in removeMultipleFromList:", err);
    }
  };

  const clearHistory = async () => {
    if (!currentUser) return;
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(userRef, { watchHistory: [] }, { merge: true });
    } catch (err) {
      console.error("Error in clearHistory:", err);
    }
  };

  const clearMyList = async () => {
    if (!currentUser) return;
    try {
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(userRef, { myList: [] }, { merge: true });
    } catch (err) {
      console.error("Error in clearMyList:", err);
    }
  };

  return (
    <UserDataContext.Provider
      value={{
        myList,
        watchHistory,
        isDataLoaded,
        toggleMyList,
        isInMyList,
        addToHistory,
        removeFromHistory,
        removeMultipleFromHistory,
        removeMultipleFromList,
        clearHistory,
        clearMyList,
      }}
    >
      {children}
    </UserDataContext.Provider>
  );
};