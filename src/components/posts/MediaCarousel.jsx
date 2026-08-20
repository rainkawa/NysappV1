import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function MediaCarousel({ media = [] }) {
  const [i, setI] = useState(0);
  if (!media.length) return null;
  const multi = media.length > 1;

  return (
    <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/10">
      <div className="flex snap-x snap-mandatory overflow-x-auto scrollbar-hide" onScroll={(e) => {
        const w = e.currentTarget.clientWidth;
        setI(Math.round(e.currentTarget.scrollLeft / w));
      }}>
        {media.map((m, idx) => (
          <div key={idx} className="min-w-full snap-center">
            {m.type === "video" ? (
              <video src={m.url} controls playsInline className="max-h-96 w-full bg-black object-contain" />
            ) : (
              <img src={m.url} alt="" className="max-h-96 w-full object-cover" />
            )}
          </div>
        ))}
      </div>

      {multi && i > 0 && (
        <button
          onClick={() => {
            const el = document.activeElement?.parentElement?.querySelector(".scrollbar-hide");
            const container = el || document.querySelector(".snap-x");
            if (container) container.scrollBy({ left: -container.clientWidth, behavior: "smooth" });
          }}
          className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}
      {multi && i < media.length - 1 && (
        <button
          onClick={() => {
            const container = document.querySelector(".snap-x");
            if (container) container.scrollBy({ left: container.clientWidth, behavior: "smooth" });
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-1.5 text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      {multi && (
        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
          {media.map((_, idx) => (
            <span key={idx} className={`h-1.5 w-1.5 rounded-full transition-colors ${idx === i ? "bg-white" : "bg-white/40"}`} />
          ))}
        </div>
      )}
    </div>
  );
}