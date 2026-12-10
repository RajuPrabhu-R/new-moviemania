import React, { useEffect, useRef } from "react";

const InfiniteScrollTrigger = ({ onTrigger, hasMore, isLoading }) => {
  const observerRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        // யூசர் கீழே வந்ததும், மேலும் டேட்டா இருந்தால் & லோடிங் ஆகாமல் இருந்தால் ட்ரிக்கர் செய்ய
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          onTrigger();
        }
      },
      { 
        threshold: 0.1, 
        rootMargin: "200px" // 👈 FIX: யூசர் ஸ்க்ரீன் முடிவுக்கு வருவதற்கு 200px முன்பே லோட் ஆகத் தொடங்கிவிடும் (Smooth UX)
      } 
    );

    const currentRef = observerRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [hasMore, isLoading, onTrigger]);

  // முழுதாக டேட்டா முடிந்துவிட்டால் மட்டும் End Message காட்ட
  if (!hasMore && !isLoading) {
    return (
      <div className="w-full py-10 text-center text-gray-500 text-sm font-medium">
        You've reached the end of the multiverse.
      </div>
    );
  }

  return (
    // 👈 FIX: இந்த ட்ரிக்கர் div எப்பொழுதும் DOM-ல் இருக்கும், அதனால் Observer பிரேக் ஆகாது
    <div ref={observerRef} className="w-full py-12 flex flex-col items-center justify-center min-h-[100px]">
      
      {/* 👈 FIX: டேட்டா நிஜமாகவே லோட் ஆகும்போது மட்டுமே Sharingan சுழலும் */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center gap-3 animate-fade-in-up">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-pink-600/20 animate-ping" />
            <img 
                src="/Itachi-sharingan.png" 
                className="w-10 h-10 animate-spin relative z-10 brightness-110 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]" 
                alt="Loading..."
            />
          </div>
          <p className="text-pink-500 font-bold text-xs uppercase tracking-[0.2em] animate-pulse">
            Summoning More Content
          </p>
        </div>
      )}
      
    </div>
  );
};

export default InfiniteScrollTrigger;
