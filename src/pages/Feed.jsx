import React, { useEffect, useState } from "react";
import Composer from "@/components/posts/Composer";
import PostCard from "@/components/posts/PostCard";
import { Loader2 } from "lucide-react";

export default function Feed() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [meResponse, postsResponse] = await Promise.all([fetch("/api/me"), fetch("/api/posts")]);
    const [me, all] = await Promise.all([meResponse.json(), postsResponse.json()]);
    setUser(me);
    setPosts(all.map((post) => ({
      ...post,
      content: post.body,
      author_id: post.author.id,
      author_name: post.author.name,
      author_handle: post.author.username,
      author_avatar: post.author.avatarUrl,
      author_verified: post.author.verified,
      created_date: post.createdAt,
      likes_count: post.likeCount,
      replies_count: post.commentCount,
      liked: post.liked,
    })));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const toggleLike = async (post) => {
    await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
    load();
  };

  if (loading) return <div className="grid h-64 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>;
  return (
    <div>
      {user && <Composer user={user} maxLength={1000} onDone={load} />}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} user={user} liked={p.liked} onLike={toggleLike} onRepostChange={load} onChange={load} onDelete={load} />
      ))}
      {posts.length === 0 && <p className="py-20 text-center text-sm text-white/35">Henüz gönderi yok.</p>}
    </div>
  );
}