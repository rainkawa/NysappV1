import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import PostCard from "@/components/posts/PostCard";
import { Button } from "@/components/ui/button";
import { Loader2, Settings } from "lucide-react";

export default function Profile() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [meResponse, postsResponse] = await Promise.all([fetch("/api/me"), fetch("/api/posts")]);
    const me = await meResponse.json();
    const all = await postsResponse.json();
    setUser(me);
    setPosts(all.filter((post) => post.author.id === id).map((post) => ({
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
    })));
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);
  if (loading) return <div className="grid h-64 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>;
  if (!user) return <p className="py-20 text-center text-sm text-white/40">Profil bulunamadı.</p>;
  const ownProfile = user.id === id;

  return (
    <div>
      <div className="border-b border-white/[0.07] px-6 py-8">
        <div className="flex items-start justify-between gap-4">
          <div><h1 className="font-display text-2xl font-semibold tracking-tight">{user.name}</h1><p className="mt-1 text-sm text-white/40">@{user.username}</p>{user.bio && <p className="mt-3 text-sm text-white/70">{user.bio}</p>}</div>
          <img src={user.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
        </div>
        {ownProfile && <Link to="/settings" className="mt-6 block"><Button variant="outline" className="w-full rounded-full border-white/20 bg-transparent text-white hover:bg-white/10"><Settings className="mr-1.5 h-4 w-4" /> Profili düzenle</Button></Link>}
      </div>
      {posts.map((post) => <PostCard key={post.id} post={post} user={user} liked={post.liked} onLike={async (target) => { await fetch(`/api/posts/${target.id}/like`, { method: "POST" }); load(); }} onRepostChange={load} />)}
      {!posts.length && <p className="py-16 text-center text-sm text-white/35">Henüz gönderi yok.</p>}
    </div>
  );
}