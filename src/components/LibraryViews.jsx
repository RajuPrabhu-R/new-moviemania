import React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Trash2, TvMinimal, Bookmark, X } from "lucide-react";
import { HistoryRowCard, MovieCard } from "./MovieCards.jsx";
import { useUserData } from "../UserDataContext.jsx";

export const WatchHistoryView = ({ isBlurEnabled }) => {
  const navigate = useNavigate();
  const { watchHistory, clearHistory, removeFromHistory } = useUserData();
  const history = watchHistory || [];

  return (
    <div className="min-h-screen bg-[#050507] animate-fade-in relative">
      <div className="sticky top-0 z-50 bg-[#08080b]/85 backdrop-blur-xl border-b border-white/[0.06] px-4 py-3.5 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors text-[13px] font-medium cursor-pointer"
        >
          <ChevronLeft size={18} />
          Back
        </button>
        <span className="text-[14px] font-semibold text-white/90 tracking-tight">Watch History</span>
        <button
          onClick={clearHistory}
          disabled={!history.length}
          className="flex items-center gap-1.5 text-red-400/90 hover:text-red-400 disabled:opacity-25 disabled:pointer-events-none text-[13px] font-medium transition-colors cursor-pointer"
        >
          <Trash2 size={14} />
          Clear all
        </button>
      </div>

      <div className="px-4 md:px-8 max-w-6xl mx-auto pt-10 pb-24 relative z-10">
        <h1
          className="text-[26px] font-bold text-white tracking-tight mb-1"
          style={{ fontFamily: "'Cooljazz', sans-serif" }}
        >
          Watch History
        </h1>
        <p className="text-[13px] text-gray-500 mb-8">
          {history.length} {history.length === 1 ? "title" : "titles"} saved
        </p>

        {!history.length ? (
          <div className="text-center py-28 text-gray-600 flex flex-col items-center">
            <TvMinimal size={48} className="mb-5 opacity-20" strokeWidth={1.5} />
            <p className="text-[15px] font-medium text-gray-400">Nothing here yet</p>
            <p className="text-[13px] mt-1 text-gray-600">Start watching and your history will appear here.</p>
            <button
              onClick={() => navigate("/")}
              className="mt-6 px-5 py-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-full text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Browse content
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5 animate-fade-in">
            {history.map((item, idx) => (
              <HistoryRowCard
                key={`${item.id}-${item.mediaType}-${idx}`}
                movie={item}
                onRemove={removeFromHistory}
                isBlurEnabled={isBlurEnabled}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const MyListView = ({ isBlurEnabled }) => {
  const navigate = useNavigate();
  const { myList, toggleMyList, isInMyList, clearMyList } = useUserData();
  const list = myList || [];

  return (
    <div className="min-h-screen bg-[#050507] animate-fade-in relative">
      <div className="sticky top-0 z-50 bg-[#08080b]/85 backdrop-blur-xl border-b border-white/[0.06] px-4 py-3.5 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors text-[13px] font-medium cursor-pointer"
        >
          <ChevronLeft size={18} /> Back
        </button>
        <span className="text-[14px] font-semibold text-white/90 tracking-tight">My List</span>
        <div className="w-16" />
      </div>

      <div className="px-4 md:px-8 max-w-6xl mx-auto pt-10 pb-24 relative z-10">
        <div className="flex items-center gap-2.5 mb-1">
          <Bookmark className="text-pink-500" size={20} fill="currentColor" />
          <h1
            className="text-[26px] font-bold text-white tracking-tight"
            style={{ fontFamily: "'Cooljazz', sans-serif" }}
          >
            My List
          </h1>
        </div>

        <div className="flex items-center justify-between mb-8">
          <p className="text-[13px] text-gray-500">
            {list.length} {list.length === 1 ? "title" : "titles"} saved
          </p>

          {list.length > 0 && (
            <button
              onClick={clearMyList}
              className="text-[11px] font-semibold text-red-400/80 hover:text-red-400 uppercase tracking-wider transition-colors px-3 py-1.5 rounded-lg hover:bg-red-500/10 cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>

        {!list.length ? (
          <div className="text-center py-28 text-gray-600 flex flex-col items-center">
            <Bookmark size={48} className="mb-5 opacity-20" strokeWidth={1.5} />
            <p className="text-[15px] font-medium text-gray-400">Your list is empty</p>
            <p className="text-[13px] mt-1 text-gray-600">Save shows and movies to watch later.</p>
            <button
              onClick={() => navigate("/")}
              className="mt-6 px-5 py-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-full text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Explore content
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 md:gap-4">
            {list.map((item, idx) => (
              <div key={`${item.id}-${idx}`} className="relative group">
                <MovieCard
                  movie={item}
                  index={idx}
                  isBlurEnabled={isBlurEnabled}
                  isInMyList={isInMyList}
                  toggleMyList={toggleMyList}
                />
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    toggleMyList(item);
                  }}
                  className="absolute top-2 right-2 w-7 h-7 bg-black/60 backdrop-blur-md rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border border-white/10 hover:bg-red-500/80 hover:text-white text-gray-300 z-50 cursor-pointer"
                  aria-label="Remove from list"
                >
                  <X size={14} strokeWidth={2.5} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
