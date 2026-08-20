import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import Composer from "@/components/posts/Composer";
import PostCard from "@/components/posts/PostCard";
import StoryBar from "@/components/stories/StoryBar";
import { Loader2 } from "lucide-react";

export default function Feed() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [likes, setLikes] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [repostMap, setRepostMap] = useState({});

  const load = async () => {
    const me = await base44.auth.me();
    setUser(me);
    const [all, myLikes, cfg, myPosts] = await Promise.all([
      base44.entities.Post.list("-created_date", 100),
      base44.entities.Like.filter({ user_id: me.id }),
      base44.entities.AppSetting.list("-created_date", 1),
      base44.entities.Post.filter({ author_id: me.id }, "-created_date", 200),
    ]);
    setPosts(all.filter((p) => !p.parent_id && !p.is_hidden));
    setLikes(myLikes);
    setSettings(cfg[0] || null);
    const rmap = {};
    myPosts.forEach((p) => { if (p.repost_of_id) rmap[p.repost_of_id] = p.id; });
    setRepostMap(rmap);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const toggleLike = async (post) => {
    const existing = likes.find((l) => l.post_id === post.id);
    if (existing) {
      await base44.entities.Like.delete(existing.id);
      await base44.entities.Post.update(post.id, { likes_count: Math.max(0, (post.likes_count || 0) - 1) });
    } else {
      await base44.entities.Like.create({ post_id: post.id, user_id: user.id });
      await base44.entities.Post.update(post.id, { likes_count: (post.likes_count || 0) + 1 });
    }
    load();
  };

  if (loading) return <div className="grid h-64 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>;
  if (settings?.maintenance_mode) return <div className="px-6 py-24 text-center text-sm text-white/50">Uygulama şu anda bakımda. Kısa süre sonra tekrar deneyin.</div>;

  return (
    <div>
      {settings?.announcement && (
        <div className="border-b border-white/[0.07] bg-white/[0.04] px-5 py-3 text-sm text-white/70">{settings.announcement}</div>
      )}
      {user && <StoryBar user={user} />}
      {settings?.allow_new_posts === false ? (
        <div className="border-b border-white/[0.07] px-5 py-4 text-sm text-white/40">Yeni paylaşımlar geçici olarak kapatıldı.</div>
      ) : (
        user && <Composer user={user} maxLength={settings?.max_post_length || 500} onDone={load} />
      )}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} user={user} liked={!!likes.find((l) => l.post_id === p.id)} onLike={toggleLike} myRepostId={repostMap[p.id]} onRepostChange={load} onChange={load} onDelete={load} />
      ))}
      {posts.length === 0 && <p className="py-20 text-center text-sm text-white/35">Henüz gönderi yok.</p>}
    </div>
  );
}