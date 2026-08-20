import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { ImagePlus, Video as VideoIcon, Loader2, X } from "lucide-react";

const MAX_PHOTOS = 10;
const MAX_VIDEO_SECONDS = 90;

function getVideoDuration(file) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => { URL.revokeObjectURL(video.src); resolve(video.duration); };
    video.onerror = () => reject(new Error("video metadata failed"));
    video.src = URL.createObjectURL(file);
  });
}

export default function Composer({ user, parent, maxLength = 500, onDone }) {
  const [text, setText] = useState("");
  const [media, setMedia] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const addPhotos = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const photoCount = media.filter((m) => m.type === "image").length;
    const remaining = MAX_PHOTOS - photoCount;
    if (remaining <= 0) { setError(`En fazla ${MAX_PHOTOS} fotoğraf`); e.target.value = ""; return; }
    const slice = files.slice(0, remaining);
    setBusy(true); setError("");
    try {
      const uploaded = await Promise.all(
        slice.map((f) => base44.integrations.Core.UploadFile({ file: f }).then((r) => ({ url: r.file_url, type: "image" })))
      );
      setMedia((m) => [...m, ...uploaded]);
    } catch { setError("Yükleme hatası"); }
    setBusy(false);
    e.target.value = "";
  };

  const addVideo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setError("");
    try {
      const duration = await getVideoDuration(file);
      if (duration > MAX_VIDEO_SECONDS) {
        setError(`Video en fazla ${MAX_VIDEO_SECONDS} sn olmalı (süre: ${Math.round(duration)} sn)`);
        setBusy(false); e.target.value = ""; return;
      }
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setMedia((m) => m.filter((x) => x.type !== "video").concat({ url: file_url, type: "video" }));
    } catch { setError("Video yüklenemedi"); }
    setBusy(false);
    e.target.value = "";
  };

  const removeMedia = (idx) => setMedia((m) => m.filter((_, i) => i !== idx));

  const submit = async () => {
    if ((!text.trim() && media.length === 0) || busy) return;
    setBusy(true);
    await base44.entities.Post.create({
      content: text.trim().slice(0, maxLength),
      media,
      author_id: user.id,
      author_name: user.display_name || user.full_name || user.email,
      author_handle: user.handle || (user.email || "").split("@")[0],
      author_avatar: user.avatar_url || undefined,
      author_role: user.role || "user",
      author_verified: !!user.is_verified,
      parent_id: parent?.id || undefined,
    });
    if (parent) {
      await base44.entities.Post.update(parent.id, { replies_count: (parent.replies_count || 0) + 1 });
    }
    setText(""); setMedia([]); setBusy(false);
    onDone && onDone();
  };

  const photoCount = media.filter((m) => m.type === "image").length;
  const hasVideo = media.some((m) => m.type === "video");

  return (
    <div className="px-5 py-4 border-b border-white/[0.07]">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={maxLength}
        rows={parent ? 2 : 3}
        placeholder={parent ? "Yanıtla..." : "Neler oluyor?"}
        className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-white placeholder:text-white/30 focus:outline-none"
      />
      {media.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-hide">
          {media.map((m, idx) => (
            <div key={idx} className="relative shrink-0">
              {m.type === "video" ? (
                <video src={m.url} className="h-24 w-24 rounded-xl border border-white/10 object-cover" />
              ) : (
                <img src={m.url} alt="" className="h-24 w-24 rounded-xl border border-white/10 object-cover" />
              )}
              <button onClick={() => removeMedia(idx)} className="absolute top-1 right-1 rounded-full bg-black/70 p-1">
                <X className="w-3 h-3 text-white" />
              </button>
            </div>
          ))}
        </div>
      )}
      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <label className="cursor-pointer text-white/40 hover:text-white transition-colors">
            <ImagePlus className="w-5 h-5" />
            <input type="file" accept="image/*" multiple className="hidden" onChange={addPhotos} />
          </label>
          <label className="cursor-pointer text-white/40 hover:text-white transition-colors">
            <VideoIcon className="w-5 h-5" />
            <input type="file" accept="video/*" className="hidden" onChange={addVideo} />
          </label>
          <span className="text-xs text-white/30">{photoCount}/{MAX_PHOTOS} foto{hasVideo ? " · video" : ""}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/30">{text.length}/{maxLength}</span>
          <Button onClick={submit} disabled={(!text.trim() && media.length === 0) || busy} className="rounded-full bg-white text-black hover:bg-white/85 h-9 px-5">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : parent ? "Yanıtla" : "Paylaş"}
          </Button>
        </div>
      </div>
    </div>
  );
}