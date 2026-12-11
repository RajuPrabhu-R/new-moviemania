import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bookmark,
  Trash2,
  ChevronLeft,
  Film,
  PlayCircle,
  Edit3,
  X,
  CheckCircle2,
  Circle,
  LogOut,
  AlertCircle,
  Loader2,
  HelpCircle,
} from "lucide-react";
import { TopNavBar, MobileMenu } from "./AppComponents";
import { MovieCard, HistoryRowCard } from "./MovieCards";
import { useUserData } from "../UserDataContext";
import { useAuth } from "../AuthContext";

const MultiDeviceIllustration = () => (
  <div className="relative w-64 h-44 mx-auto mb-6 flex items-center justify-center select-none">
    <div className="absolute w-44 h-24 bg-gradient-to-r from-pink-600/20 via-purple-600/20 to-cyan-500/20 blur-2xl rounded-full" />

    <svg
      viewBox="0 0 280 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)]"
    >
      <defs>
        <linearGradient id="orbitGrad" x1="20" y1="90" x2="260" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ec4899" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="screenGrad" x1="70" y1="35" x2="210" y2="125" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="100%" stopColor="#121215" />
        </linearGradient>
        <linearGradient id="deviceGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3f3f46" />
          <stop offset="100%" stopColor="#18181b" />
        </linearGradient>
      </defs>

      <path
        d="M 28 96 C 28 68, 252 68, 252 96"
        stroke="url(#orbitGrad)"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.45"
      />

      <g>
        <path d="M 122 132 L 158 132 L 164 140 L 116 140 Z" fill="#27272a" />
        <rect x="135" y="122" width="10" height="10" fill="#1f1f23" />
        <rect
          x="74"
          y="38"
          width="132"
          height="84"
          rx="8"
          fill="url(#screenGrad)"
          stroke="#3f3f46"
          strokeWidth="2"
        />
        <path
          d="M 80 44 L 150 44 L 115 116 L 80 116 Z"
          fill="white"
          fillOpacity="0.03"
        />
      </g>

      <g transform="translate(52, 66) rotate(-14)">
        <rect
          x="0"
          y="0"
          width="36"
          height="58"
          rx="6"
          fill="url(#deviceGrad)"
          stroke="#52525b"
          strokeWidth="1.5"
        />
        <rect x="3" y="5" width="30" height="48" rx="3" fill="#141417" />
        <circle cx="18" cy="3" r="1" fill="#71717a" />
      </g>

      <g transform="translate(194, 62) rotate(14)">
        <rect
          x="0"
          y="0"
          width="32"
          height="56"
          rx="6"
          fill="url(#deviceGrad)"
          stroke="#52525b"
          strokeWidth="1.5"
        />
        <rect x="3" y="5" width="26" height="46" rx="3" fill="#141417" />
        <rect x="13" y="2.5" width="6" height="1.5" rx="0.75" fill="#71717a" />
      </g>

      <path
        d="M 28 96 C 28 124, 252 124, 252 96"
        stroke="url(#orbitGrad)"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <circle cx="44" cy="108" r="2.5" fill="#ec4899" />
      <circle cx="236" cy="106" r="2.5" fill="#06b6d4" />
    </svg>
  </div>
);

const Profile = ({ isMenuOpen, setIsMenuOpen, isBlurEnabled, setIsBlurEnabled }) => {
  const navigate = useNavigate();
  const { currentUser, logout, loading: authLoading } = useAuth();

  const {
    myList,
    watchHistory,
    clearHistory,
    clearMyList,
    isInMyList,
    toggleMyList,
    removeMultipleFromHistory,
    removeMultipleFromList,
    loading,
  } = useUserData();

  const [activeTab, setActiveTab] = useState("history");
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [modalConfig, setModalConfig] = useState({ message: "", onConfirm: null });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentUser, navigate]);

  useEffect(() => {
    setIsEditMode(false);
    setSelectedItems([]);
  }, [activeTab]);

  const handleLogout = async () => {
    try {
      if (logout) await logout();
      navigate("/login");
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070709] text-white flex items-center justify-center lg:ml-20">
        <Loader2 size={36} className="animate-spin text-pink-500" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div
        className="min-h-screen bg-[#070709] text-white flex flex-col relative overflow-hidden lg:ml-20 font-poppins animate-fade-in"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80 pointer-events-none" />

        <div className="relative z-20">
          <TopNavBar
            isBlurEnabled={isBlurEnabled}
            setIsBlurEnabled={setIsBlurEnabled}
          />
        </div>
        <MobileMenu
          isOpen={isMenuOpen}
          setIsOpen={setIsMenuOpen}
        />

        <div className="relative z-20 flex justify-end px-5 pt-16 lg:pt-8 lg:px-10">
          <button
            onClick={() => setShowHelpModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-gray-300 hover:text-white text-xs sm:text-sm font-medium transition-all backdrop-blur-md cursor-pointer"
          >
            <HelpCircle size={16} className="text-gray-400" />
            <span>Help &amp; Support</span>
          </button>
        </div>

        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-24 text-center -mt-8">
          <MultiDeviceIllustration />

          <h1 className="text-2xl sm:text-3xl md:text-[32px] font-bold text-white tracking-tight mb-3">
            Log in to Movie
            <span
              className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500 ml-0.5"
              style={{ fontFamily: "'Cooljazz', sans-serif" }}
            >
              Mania
            </span>
          </h1>

          <p className="text-gray-400 text-xs sm:text-sm max-w-xs sm:max-w-sm leading-relaxed mb-8">
            Start watching from where you left off, keep a watchlist,
            personalise and more.
          </p>

          <button
            onClick={() => navigate("/login")}
            className="w-full max-w-[220px] bg-white hover:bg-gray-200 active:scale-[0.98] text-black font-bold text-sm py-3.5 px-8 rounded-full transition-all shadow-[0_0_30px_rgba(255,255,255,0.15)] cursor-pointer"
          >
            Log In
          </button>
        </div>

        {showHelpModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center px-4">
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setShowHelpModal(false)}
            />
            <div className="relative bg-[#141417] border border-white/10 rounded-2xl p-6 max-w-sm w-full text-left shadow-2xl animate-fade-in-up">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <HelpCircle size={18} className="text-pink-500" />
                  Help &amp; Support
                </h3>
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="text-gray-400 hover:text-white p-1 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-gray-400 text-xs sm:text-sm leading-relaxed mb-5">
                Sign in with your email account to sync your Watch History and
                Saved List across your phone, tablet, and desktop seamlessly.
              </p>
              <button
                onClick={() => {
                  setShowHelpModal(false);
                  navigate("/login");
                }}
                className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Continue to Sign In
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const currentData = activeTab === "history" ? watchHistory : myList;
  const latestWatch = watchHistory?.length > 0 ? watchHistory[0] : null;

  const toggleSelection = (movie) => {
    if (selectedItems.some((item) => item.id === movie.id)) {
      setSelectedItems(selectedItems.filter((item) => item.id !== movie.id));
    } else {
      setSelectedItems([...selectedItems, movie]);
    }
  };

  const handleClearAll = () => {
    setModalConfig({
      message: `Are you sure you want to clear your entire ${
        activeTab === "history" ? "Watch History" : "Saved List"
      }? This action cannot be undone.`,
      onConfirm: () => {
        if (activeTab === "history") clearHistory();
        else clearMyList();
        setIsEditMode(false);
        setSelectedItems([]);
        setShowModal(false);
      },
    });
    setShowModal(true);
  };

  const handleDeleteSelected = () => {
    if (selectedItems.length === 0) return;
    setModalConfig({
      message: `Are you sure you want to delete ${selectedItems.length} selected items?`,
      onConfirm: () => {
        if (activeTab === "history") removeMultipleFromHistory(selectedItems);
        else removeMultipleFromList(selectedItems);
        setIsEditMode(false);
        setSelectedItems([]);
        setShowModal(false);
      },
    });
    setShowModal(true);
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white pb-24 relative overflow-hidden lg:ml-20 animate-fade-in">
      {latestWatch && !loading && latestWatch.backdrop_path && (
        <div className="absolute top-0 left-0 w-full h-[400px] md:h-[450px] z-0 pointer-events-none animate-fade-in">
          <div
            className="w-full h-full bg-cover bg-center md:bg-top opacity-30"
            style={{
              backgroundImage: `url(https://image.tmdb.org/t/p/w1280${latestWatch.backdrop_path})`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/75 to-transparent" />
        </div>
      )}

      <div className="relative z-10">
        <TopNavBar
          isBlurEnabled={isBlurEnabled}
          setIsBlurEnabled={setIsBlurEnabled}
        />
      </div>
      <MobileMenu
        isOpen={isMenuOpen}
        setIsOpen={setIsMenuOpen}
      />

      <div className="pt-8 mt-10 md:pt-16 px-4 md:px-12 max-w-[1600px] mx-auto relative z-10">
        <div className="mb-10 flex flex-col md:flex-row items-center md:items-end justify-between gap-6 relative z-10 border-b border-white/[0.08] pb-8">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left w-full">
            <button
              onClick={() => navigate(-1)}
              className="hidden md:flex w-10 h-10 rounded-full bg-black/40 hover:bg-white/10 border border-white/15 items-center justify-center transition-all cursor-pointer"
              aria-label="Go back"
            >
              <ChevronLeft size={24} />
            </button>

            <div className="relative">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-pink-600 to-purple-600 flex items-center justify-center text-4xl md:text-6xl font-bold uppercase shadow-lg border border-white/15">
                {currentUser.email.charAt(0)}
              </div>
            </div>

            <div className="flex-1">
              <h1 className="text-3xl md:text-5xl font-bold uppercase tracking-tight mb-2">
                {currentUser.display ||
                  currentUser.email.split("@")[0].replace(/[0-9]/g, "")}
              </h1>
              <p className="text-gray-400 text-sm md:text-base mb-4">
                {currentUser.email}
              </p>

              <div className="flex items-center justify-center md:justify-start gap-4">
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <PlayCircle size={18} className="text-pink-400" />
                  <span className="font-semibold text-white">
                    {watchHistory?.length || 0}
                  </span>{" "}
                  Watched
                </div>
                <span className="text-gray-700">|</span>
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <Bookmark size={18} className="text-pink-400" />
                  <span className="font-semibold text-white">
                    {myList?.length || 0}
                  </span>{" "}
                  Saved
                </div>
              </div>
            </div>

            <div className="mt-4 md:mt-0">
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-5 py-2.5 bg-pink-600 text-white hover:bg-pink-700 rounded-full text-sm font-medium transition-all cursor-pointer active:scale-95"
              >
                <LogOut size={18} /> Sign Out
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
          <div className="flex gap-6 w-full sm:w-auto mb-3">
            <button
              onClick={() => setActiveTab("history")}
              className={`relative pb-2 text-lg pt-2 font-medium transition-all duration-300 cursor-pointer ${
                activeTab === "history"
                  ? "text-white"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              {activeTab === "history" && (
                <span className="absolute inset-x-0 bottom-0 h-1 bg-pink-600 rounded-full" />
              )}
              Watch History
            </button>
            <button
              onClick={() => setActiveTab("list")}
              className={`relative pb-2 text-lg pt-2 font-medium transition-all duration-300 cursor-pointer ${
                activeTab === "list"
                  ? "text-white"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              {activeTab === "list" && (
                <span className="absolute inset-x-0 bottom-0 h-1 bg-pink-600 rounded-full" />
              )}
              My List
            </button>
          </div>

          {!loading && currentData?.length > 0 && (
            <div className="flex items-center gap-3 w-full sm:w-auto">
              {!isEditMode ? (
                <button
                  onClick={() => setIsEditMode(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-pink-600 hover:bg-pink-700 rounded-full text-sm font-medium text-white transition-all cursor-pointer"
                >
                  <Edit3 size={16} /> Edit List
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setIsEditMode(false);
                      setSelectedItems([]);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-medium transition-all cursor-pointer"
                  >
                    Done
                  </button>
                  <button
                    onClick={handleDeleteSelected}
                    disabled={selectedItems.length === 0}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedItems.length > 0
                        ? "bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                        : "bg-gray-800 text-gray-500 cursor-not-allowed"
                    }`}
                  >
                    <Trash2 size={16} /> Remove
                  </button>
                  <button
                    onClick={handleClearAll}
                    className="flex items-center gap-2 px-4 py-2 bg-transparent hover:text-red-400 text-gray-400 text-sm font-medium transition-all cursor-pointer"
                  >
                    Clear All
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 px-4 text-center animate-fade-in">
            <Loader2 size={44} className="text-pink-500 animate-spin mb-4" />
            <h3 className="text-lg font-medium text-gray-400 tracking-wide">
              Fetching your cinematic universe...
            </h3>
          </div>
        ) : currentData?.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 md:gap-4 animate-fade-in-up">
            {currentData.map((movie, idx) => {
              const isSelected = selectedItems.some((item) => item.id === movie.id);

              return (
                <div
                  key={`${movie.id}-${idx}-${activeTab}`}
                  className="relative group cursor-pointer"
                >
                  {activeTab === "history" ? (
                    <HistoryRowCard
                      movie={movie}
                      isBlurEnabled={isBlurEnabled}
                    />
                  ) : (
                    <MovieCard
                      movie={movie}
                      isBlurEnabled={isBlurEnabled}
                      isInMyList={isInMyList}
                      toggleMyList={toggleMyList}
                    />
                  )}

                  {isEditMode && (
                    <div
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleSelection(movie);
                      }}
                      className={`absolute inset-0 z-40 rounded-xl flex items-center justify-center transition-all duration-200 ${
                        isSelected
                          ? "bg-black/60 border-2 border-pink-500"
                          : "bg-black/40 hover:bg-black/20"
                      }`}
                    >
                      <div
                        className={`p-1 rounded-full transition-transform duration-200 ${
                          isSelected
                            ? "scale-110 bg-white text-pink-600"
                            : "scale-100 text-white/60"
                        }`}
                      >
                        {isSelected ? (
                          <CheckCircle2
                            size={32}
                            className="fill-pink-600 text-white"
                          />
                        ) : (
                          <Circle size={32} />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-32 px-4 text-center animate-fade-in">
            <div className="w-24 h-24 rounded-full border-2 border-white/10 flex items-center justify-center mb-6">
              {activeTab === "history" ? (
                <Film size={40} className="text-gray-600" />
              ) : (
                <Bookmark size={40} className="text-gray-600" />
              )}
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">
              {activeTab === "history"
                ? "No Watch History"
                : "Your List is Empty"}
            </h3>
            <p className="text-gray-400 max-w-md mx-auto mb-8">
              {activeTab === "history"
                ? "Titles you watch will appear here."
                : "Add shows and movies to your list to easily find them later."}
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-all cursor-pointer"
            >
              Find Something to Watch
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
            onClick={() => setShowModal(false)}
          />
          <div className="relative bg-[#141417] border border-white/[0.1] rounded-2xl p-6 w-full max-w-sm shadow-[0_0_40px_rgba(0,0,0,0.8)] animate-fade-in">
            <div className="flex items-center gap-3 mb-4 text-white">
              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                <AlertCircle size={20} className="text-pink-600" />
              </div>
              <h3 className="text-xl font-bold tracking-tight">
                Confirm Action
              </h3>
            </div>
            <p className="text-gray-400 mb-8 text-[15px] leading-relaxed">
              {modalConfig.message}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-white/[0.08] hover:bg-white/[0.15] transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={modalConfig.onConfirm}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-pink-600 hover:bg-pink-700 shadow-lg transition-all cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
