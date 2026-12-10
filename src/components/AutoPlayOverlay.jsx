import React from 'react';
import { Play, X, FastForward } from 'lucide-react';

const AUTO_PLAY_THRESHOLD = 12;

const AutoPlayOverlay = ({ nextEpisode, countdown, onCancel, onPlayNow }) => {
    if (!nextEpisode || typeof countdown !== 'number' || Number.isNaN(countdown)) {
        return null;
    }

    const widthPercentage = Math.max(0, Math.min(100, (countdown / AUTO_PLAY_THRESHOLD) * 100));
    const seasonNumber = nextEpisode.season_number || '';
    const episodeNumber = nextEpisode.episode_number || '';
    const rawTitle = nextEpisode.name ?? nextEpisode.title ?? 'Next Episode';
    const nextEpisodeTitle = typeof rawTitle === 'string' || typeof rawTitle === 'number' ? rawTitle : 'Next Episode';

    return (
        <div className="absolute bottom-4 right-4 z-[999999] w-[calc(100%-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-neutral-950/85 shadow-[0_8px_32px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300 sm:bottom-8 sm:right-8 sm:w-[22rem]">
            <div className="p-5">
                <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-pink-500">
                        <FastForward size={16} className="animate-pulse" />
                        <span className="text-xs font-bold uppercase tracking-wider">
                            Up Next in {countdown}s
                        </span>
                    </div>
                    <button
                        onClick={onCancel}
                        className="rounded-full bg-white/5 p-1.5 text-neutral-400 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
                        title="Cancel AutoPlay"
                    >
                        <X size={14} strokeWidth={3} />
                    </button>
                </div>

                <div className="mb-5">
                    <h4 className="line-clamp-1 text-base font-bold text-white sm:text-lg">
                        {nextEpisodeTitle}
                    </h4>
                    <p className="mt-1 text-xs font-medium text-neutral-400 sm:text-sm">
                        Season {seasonNumber} • Episode {episodeNumber}
                    </p>
                </div>

                <button
                    onClick={onPlayNow}
                    className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-pink-600 px-4 py-3 font-bold text-white transition-all duration-300 hover:bg-pink-500 hover:shadow-[0_0_20px_rgba(219,39,119,0.5)] active:scale-[0.98] cursor-pointer"
                >
                    <Play size={16} fill="currentColor" className="transition-transform group-hover:scale-110" />
                    <span>Play Now</span>
                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-500 group-hover:translate-x-full" />
                </button>
            </div>

            <div className="h-1.5 w-full bg-neutral-800">
                <div
                    className="h-full bg-pink-500 shadow-[0_0_10px_rgba(219,39,119,0.8)] transition-all duration-1000 ease-linear"
                    style={{ width: `${widthPercentage}%` }}
                />
            </div>
        </div>
    );
};

export default AutoPlayOverlay;
