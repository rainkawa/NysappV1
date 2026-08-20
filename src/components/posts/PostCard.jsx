import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Heart, MessageCircle, Repeat2, MoreHorizontal, Trash2 } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { tr } from "date-fns/locale";
import { base44 } from "@/api/base44Client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import MediaCarousel from "./MediaCarousel";
import AuthorBadge from "./AuthorBadge";
import ReportDialog from "./ReportDialog";

export default function PostCard({ post, user, liked, onLike, myRepostId, onRepostChange, onDelete, onChange }) {
  const [reportOpen, setReportOpen] = useState(false);
  const initial = (post.author_name || "?").charAt(0).toUpperCase();
  const isAdmin = post.author_role === "admin";
  const nameCls = isAdmin ? "text-rose-400" : "text-white";

  const doRepost = async () => {
    if (!user) return;
    if (myRepostId) {
      await base44.entities.Post.delete(myRepostId);
      await base44.entities.Post.update(post.id, { reposts_count: Math.max(0, (post.reposts_count || 0) - 1) });
    } else {
      await base44.entities.Post.create({
        content: "",
        author_id: user.id,
        author_name: user.display_name || user.full_name || user.email,
        author_handle: user.handle || (user.email || "").split("@")[0],
        author_avatar: user.avatar_url || undefined,
        author_role: user.role || "user",
        author_verified: !!user.is_verified,
        repost_of_id: post.id,
        repost_of_name: post.author_name,
        repost_of_handle: post.author_handle,
        repost_of_content: post.content,
        repost_of_media: post.media || (post.image_url ? [{ url: post.image_url, type: "image" }] : []),
      });
      await base44.entities.Post.update(post.id, { reposts_count: (post.reposts_count || 0) + 1 });
    }
    onRepostChange && onRepostChange();
  };

  const remove = async () => {
    await base44.entities.Post.delete(post.id);
    onDelete && onDelete();
  };

  return (
    <article className="flex gap-3 px-5 py-4 border-b border-white/[0.07]">
      <div className="shrink-0">
        {post.author_avatar ? (
          <img src={post.author_avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
        ) : (
          <div className="w-10 h-10 rounded-full bg-white/10 grid place-items-center text-sm text-white/70">{initial}</div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {post.repost_of_id && (
          <div className="mb-1.5 flex items-center gap-1.5 text-xs text-white/40">
            <Repeat2 className="h-3.5 w-3.5" /> {post.author_name} yeniden paylaştı
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Link to={`/profile/${post.author_id}`} className={`text-[15px] font-semibold tracking-tight hover:underline ${nameCls}`}>
              {post.author_name || "kullanıcı"}
            </Link>
            <AuthorBadge role={post.author_role} verified={post.author_verified} />
            <span className="text-xs text-white/35">
              {post.created_date ? formatDistanceToNowStrict(new Date(post.created_date), { locale: tr }) : ""}
            </span>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="rounded-full p-1 text-white/40 hover:bg-white/10 hover:text-white">
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="border-white/10 bg-zinc-900 text-white">
              <DropdownMenuItem onClick={doRepost} className="hover:bg-white/10 focus:bg-white/10 cursor-pointer">
                <Repeat2 className="mr-2 h-4 w-4" /> {myRepostId ? "Repostu kaldır" : "Yeniden paylaş"}
              </DropdownMenuItem>
              {user?.id === post.author_id ? (
                <DropdownMenuItem onClick={remove} className="hover:bg-rose-500/15 focus:bg-rose-500/15 text-rose-300 cursor-pointer">
                  <Trash2 className="mr-2 h-4 w-4" /> Sil
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => setReportOpen(true)} className="hover:bg-white/10 focus:bg-white/10 cursor-pointer">
                  <MoreHorizontal className="mr-2 h-4 w-4" /> Şikayet et
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {post.content && (
          <Link to={`/post/${post.id}`} className="block">
            <p className="mt-1 whitespace-pre-wrap text-[15px] leading-relaxed text-white/90">{post.content}</p>
          </Link>
        )}

        {post.media && post.media.length > 0 && <MediaCarousel media={post.media} />}

        {post.repost_of_id && (
          <Link to={`/post/${post.repost_of_id}`} className="mt-3 block rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-white/80">{post.repost_of_name}</span>
              <AuthorBadge role={post.repost_of_role} verified={post.repost_of_verified} />
            </div>
            {post.repost_of_content && <p className="mt-1 text-sm text-white/70 line-clamp-3">{post.repost_of_content}</p>}
            {post.repost_of_media && post.repost_of_media.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-1">
                {post.repost_of_media.slice(0, 2).map((m, idx) => (
                  m.type === "video" ? (
                    <video key={idx} src={m.url} className="rounded-lg max-h-32 w-full object-cover" />
                  ) : (
                    <img key={idx} src={m.url} alt="" className="rounded-lg max-h-32 w-full object-cover" />
                  )
                ))}
              </div>
            )}
          </Link>
        )}

        <div className="mt-3 flex items-center gap-5 text-white/50">
          <button onClick={() => onLike && onLike(post)} className="flex items-center gap-1.5 transition-colors hover:text-rose-400">
            <Heart className={`w-[18px] h-[18px] transition-transform active:scale-90 ${liked ? "fill-rose-500 text-rose-500" : ""}`} />
            <span className="text-xs">{post.likes_count || 0}</span>
          </button>
          <Link to={`/post/${post.id}`} className="flex items-center gap-1.5 transition-colors hover:text-white">
            <MessageCircle className="w-[18px] h-[18px]" />
            <span className="text-xs">{post.replies_count || 0}</span>
          </Link>
          <button onClick={doRepost} className={`flex items-center gap-1.5 transition-colors hover:text-emerald-400 ${myRepostId ? "text-emerald-400" : ""}`}>
            <Repeat2 className={`w-[18px] h-[18px] transition-transform active:scale-90 ${myRepostId ? "fill-emerald-500" : ""}`} />
            <span className="text-xs">{post.reposts_count || 0}</span>
          </button>
        </div>
      </div>

      <ReportDialog post={post} user={user} open={reportOpen} onClose={() => setReportOpen(false)} />
    </article>
  );
}