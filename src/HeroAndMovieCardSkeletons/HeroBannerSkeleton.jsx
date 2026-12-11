export const HeroBannerSkeleton = () => (
  <section
    aria-status="Loading featured content"
    className="relative w-full h-[580px] sm:h-[640px] md:h-[780px] p-3.5 sm:p-6 lg:pl-28 lg:pr-8 lg:pt-6 lg:pb-6 flex flex-col justify-center items-center"
  >
    <div className="relative w-full h-full rounded-2xl md:rounded-[28px] overflow-hidden border border-white/[0.08] bg-[#0a0a0f]">
      <div className="absolute inset-0 skeleton-shimmer" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/45 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/85 via-[#050507]/30 to-transparent" />

      {/* Top HUD placeholders */}
      <div className="absolute top-0 inset-x-0 flex items-center justify-between px-5 sm:px-8 md:px-10 pt-5 sm:pt-7">
        <div className="flex items-center gap-2.5">
          <div className="h-6 w-24 rounded-full bg-white/[0.08] animate-pulse" />
          <div className="hidden sm:block h-6 w-16 rounded-full bg-white/[0.06] animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block h-8 w-36 rounded-full bg-white/[0.06] animate-pulse" />
          <div className="h-8 w-8 rounded-full bg-white/[0.06] animate-pulse" />
        </div>
      </div>

      {/* Bottom Stage placeholders */}
      <div className="absolute bottom-0 inset-x-0 px-5 sm:px-8 md:px-10 pb-8 md:pb-12 flex flex-col items-center lg:items-start gap-4">
        <div className="h-12 md:h-16 w-60 sm:w-80 rounded-2xl bg-white/[0.08] animate-pulse" />
        <div className="flex items-center gap-2">
          <div className="h-6 w-16 rounded-full bg-white/[0.07] animate-pulse" />
          <div className="h-6 w-14 rounded-full bg-white/[0.06] animate-pulse" />
          <div className="h-6 w-20 rounded-full bg-white/[0.06] animate-pulse" />
        </div>
        <div className="hidden sm:block space-y-2 w-full max-w-xl">
          <div className="h-3.5 w-full rounded bg-white/[0.06] animate-pulse" />
          <div className="h-3.5 w-4/5 rounded bg-white/[0.05] animate-pulse" />
        </div>
        <div className="flex items-center gap-3 w-full max-w-[360px] pt-1">
          <div className="flex-1 h-12 rounded-full bg-white/[0.14] animate-pulse" />
          <div className="flex-1 h-12 rounded-full bg-white/[0.07] animate-pulse" />
        </div>
      </div>
    </div>
  </section>
);
