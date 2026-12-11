import React, { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Star } from "lucide-react";
import { createSlug } from "../utils/helpers";
import { prefetchMediaDetails } from "../api/tmdb";

const RelatedContent = React.memo(({ recommendations }) => {
  const navigate = useNavigate();

  const handleItemClick = useCallback(
    (item) => {
      const itemType = item.media_type === "tv" || item.first_air_date ? "tv" : "movie";
      const itemTitle = item.title || item.name;
      const slug = createSlug(itemTitle);

      navigate(`/movie/${item.id}/${slug}?type=${itemType}`);
    },
    [navigate]
  );

  if (!recommendations || recommendations.length === 0) {
    return (
      <div className="p-4 sm:p-6 text-gray-500 text-sm">
        No similar content found.
      </div>
    );
  }

  return (
    <div className="py-1">
      <div className="flex flex-row overflow-x-auto gap-3.5 pb-3 scrollbar-hide snap-x snap-proximity scroll-smooth">
        {recommendations.map((item) => {
          const itemType = item.media_type === "tv" || item.first_air_date ? "tv" : "movie";
          const posterUrl = item.poster_path
            ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
            : "/No-Poster.png";
          const title = item.title || item.name;
          const year =
            item.release_date?.split("-")[0] || item.first_air_date?.split("-")[0];

          return (
            <div
              key={`${item.id}-${itemType}`}
              data-cursor="view"
              onMouseEnter={() => prefetchMediaDetails(itemType, item.id)}
              onClick={() => handleItemClick(item)}
              className="flex-none w-[135px] sm:w-[155px] md:w-[172px] group cursor-pointer snap-start"
            >
              <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-[#111115] border border-white/[0.08] group-hover:border-pink-500/45 shadow-[0_6px_18px_rgba(0,0,0,0.45)] group-hover:-translate-y-1 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <img
                  src={posterUrl}
                  alt={title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transform-gpu transition-transform duration-500 group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-90 transition-opacity" />
                {item.vote_average > 0 && (
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-bold text-amber-300">
                    <Star size={9} fill="currentColor" />
                    {item.vote_average.toFixed(1)}
                  </span>
                )}
                {year && (
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-md border border-white/10 font-mono text-[10px] text-gray-300">
                    {year}
                  </span>
                )}
              </div>

              <p className="mt-2 px-1 text-xs font-medium line-clamp-1 text-gray-300 group-hover:text-white transition-colors text-center">
                {title}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
});
RelatedContent.displayName = "RelatedContent";

export default RelatedContent;
