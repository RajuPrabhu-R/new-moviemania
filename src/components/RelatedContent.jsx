import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star } from "lucide-react";

const createSlug = (title) => {
    if (!title) return '';
    return title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
};

const RelatedContent = ({ recommendations }) => {
    const navigate = useNavigate();

    const handleItemClick = useCallback((item) => {
        const itemType = item.media_type === 'tv' || item.first_air_date ? 'tv' : 'movie';
        const itemTitle = item.title || item.name;
        const slug = createSlug(itemTitle);

        navigate(`/movie/${item.id}/${slug}?type=${itemType}`); 
        window.scrollTo(0, 0);
    }, [navigate]);

    if (!recommendations || recommendations.length === 0) {
        return (
            <div className="p-4 sm:p-6 text-gray-500 text-sm">
                No similar content found.
            </div>
        );
    }

    return (
        <div className="p-2 sm:p-3">
            {/* CHANGED: Swapped grid classes for flex, flex-row, and overflow-x-auto for horizontal scrolling */}
            <div className="flex flex-row overflow-x-auto gap-x-2">
                {recommendations.map(item => {
                    const posterUrl = item.poster_path ? 
                        `https://image.tmdb.org/t/p/w300${item.poster_path}` : 
                        '/No-Poster.png';

                    return (
                        <div 
                            key={item.id} 
                            onClick={() => handleItemClick(item)}
                    
className="flex-none w-[160px] sm:w-[120px] md:w-[170px] p-4 group cursor-pointer transition rounded-md overflow-hidden relative bg-white/5 border border-white/5"
                        >
                            <div className="aspect-[2/3] overflow-hidden transform duration-300 hover:scale-[1.05]">
                                <img 
                                    src={posterUrl} 
                                    alt={item.title || item.name} 
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                            </div>

                            <div className="p-3">
                                <p className="text-xs font-bold line-clamp-1 text-gray-200 group-hover:text-white transition-colors">
                                    {item.title || item.name}
                                </p>
                                <div className="flex items-center justify-between mt-2">
                                    <p className="text-[10px] text-gray-500">
                                        {item.release_date?.split('-')[0] || item.first_air_date?.split('-')[0]}
                                    </p>
                                    <p className="text-[10px] text-gray-400 flex items-center">
                                        <Star size={10} className="text-yellow-500 fill-yellow-500 mr-1" />
                                        {item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default RelatedContent;