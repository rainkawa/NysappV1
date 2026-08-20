import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PostCard from "@/components/posts/PostCard";
import Composer from "@/components/posts/Composer";
import { Loader2 } from "lucide-react";

export default function PostDetail() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [replies, setReplies] = useState([]);
  const [user, setUser] = useState(null);
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [repostMap, setRepostMap] = useState({});

  const load = async () => {
    const me = await base44.auth.me();
    setUser(me);
    const [p, r, myLikes, myPosts] = await Promise.all([
      base44.entities.Post.get(id),
      base44.entities.Post.filter({ parent_id: id }, "-created_date", 100),
      base44.entities.Like.filter({ user_id: me.id }),
      base44.entities.Post.filter({ author_id: me.id }, "-created_date", 200),
    ]);
    setPost(p);
    setReplies(r.filter((x) => !x.is_hidden));
    setLikes(myLikes);
    const rmap = {};
    myPosts.forEach((x) => { if (x.repost_of_id) rmap[x.repost_of_id] = x.id; });
    setRepostMap(rmap);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const toggleLike = async (target) => {
    const existing = likes.find((l) => l.post_id === target.id);
    if (existing) {
      await base44.entities.Like.delete(existing.id);
      await base44.entities.Post.update(target.id, { likes_count: Math.max(0, (target.likes_count || 0) - 1) });
    } else {
      await base44.entities.Like.create({ post_id: target.id, user_id: user.id });
      await base44.entities.Post.update(target.id, { likes_count: (target.likes_count || 0) + 1 });
    }
    load();
  };

  if (loading) return <div className="grid h-64 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>;
  if (!post) return <p className="py-20 text-center text-sm text-white/40">Gönderi bulunamadı.</p>;

  return (
    <div>
      <PostCard post={post} user={user} liked={!!likes.find((l) => l.post_id === post.id)} onLike={toggleLike} myRepostId={repostMap[post.id]} onRepostChange={load} onChange={load} onDelete={load} />
      {user && <Composer user={user} parent={post} onDone={load} />}
      {replies.map((r) => (
        <PostCard key={r.id} post={r} user={user} liked={!!likes.find((l) => l.post_id === r.id)} onLike={toggleLike} myRepostId={repostMap[r.id]} onRepostChange={load} onChange={load} onDelete={load} />
      ))}
      {replies.length === 0 && <p className="py-16 text-center text-sm text-white/35">Henüz yanıt yok.</p>}
    </div>
  );
}