export const MovieCardSkeleton = () => (
  <div role="status" aria-label="Loading title" className="w-full flex flex-col gap-2.5">
    <div className="relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-[#111115] border border-white/[0.06]">
      <div className="absolute inset-0 skeleton-shimmer" />
    </div>
    <div className="px-2">
      <div className="h-3.5 bg-white/[0.07] rounded-full w-3/4 mx-auto animate-pulse" />
    </div>
  </div>
);
