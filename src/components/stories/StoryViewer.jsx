import React, { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { X } from "lucide-react";

export default function StoryViewer({ groups, initialGroup, initialIndex, user, onClose, onMarkViewed }) {
  const [group, setGroup] = useState(initialGroup);
  const [idx, setIdx] = useState(initialGroup[0]?._new ? 0 : initialIndex);
  const [progress, setProgress] = useState(0);
  const timer = useRef(null);
  const fileRef = useRef(null);

  const story = group[idx];
  const isNew = story?._new;

  const startTimer = (duration) => {
    clearInterval(timer.current);
    setProgress(0);
    const start = Date.now();
    timer.current = setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / (duration * 1000)) * 100);
      setProgress(p);
      if (p >= 100) next();
    }, 50);
  };

  useEffect(() => {
    if (isNew) { clearInterval(timer.current); return; }
    onMarkViewed && onMarkViewed(story);
    const duration = story?.media_type === "video" ? 15 : 5;
    startTimer(duration);
    return () => clearInterval(timer.current);
  }, [idx, group]);

  const next = () => {
    if (idx + 1 < group.length) setIdx(idx + 1);
    else {
      const gi = groups.findIndex((g) => g[0]?.author_id === group[0]?.author_id);
      if (gi >= 0 && gi + 1 < groups.length) { setGroup(groups[gi + 1]); setIdx(0); }
      else onClose();
    }
  };

  const prev = () => {
    if (idx > 0) setIdx(idx - 1);
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const type = file.type.startsWith("video") ? "video" : "image";
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    const created = await base44.entities.Story.create({
      author_id: user.id,
      author_name: user.display_name || user.full_name || user.email,
      author_handle: user.handle || (user.email || "").split("@")[0],
      author_avatar: user.avatar_url || undefined,
      media_url: file_url,
      media_type: type,
      viewed_by: [user.id],
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* progress bars */}
      <div className="absolute top-2 left-0 right-0 z-10 flex gap-1 px-2">
        {group.map((_, i) => (
          <div key={i} className="h-0.5 flex-1 rounded-full bg-white/25 overflow-hidden">
            <div className="h-full bg-white" style={{ width: i < idx ? "100%" : i === idx ? `${progress}%` : "0%" }} />
          </div>
        ))}
      </div>

      <div className="absolute top-6 left-3 z-10 flex items-center gap-2">
        {story?.author_avatar && <img src={story.author_avatar} alt="" className="h-8 w-8 rounded-full object-cover" />}
        <span className="text-sm font-medium text-white">{story?.author_name}</span>
      </div>
      <button onClick={onClose} className="absolute top-6 right-3 z-10 text-white">
        <X className="h-6 w-6" />
      </button>

      {isNew ? (
        <div className="grid h-full place-items-center">
          <label className="cursor-pointer rounded-full bg-white/10 px-6 py-3 text-white">
            Hikaye ekle
            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={upload} />
          </label>
        </div>
      ) : story?.media_type === "video" ? (
        <video src={story.media_url} autoPlay playsInline className="h-full w-full object-contain" onLoadedMetadata={(e) => startTimer(Math.min(15, e.currentTarget.duration))} />
      ) : (
        <img src={story.media_url} alt="" className="h-full w-full object-contain" />
      )}

      {!isNew && (
        <>
          <button onClick={prev} className="absolute left-0 top-0 h-full w-1/3" />
          <button onClick={next} className="absolute right-0 top-0 h-full w-1/3" />
        </>
      )}
    </div>
  );
}