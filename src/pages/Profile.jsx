import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PostCard from "@/components/posts/PostCard";
import AuthorBadge from "@/components/posts/AuthorBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2, Settings, Lock, MessageCircle } from "lucide-react";

export default function Profile() {
  const { id } = useParams();
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [replies, setReplies] = useState([]);
  const [reposts, setReposts] = useState([]);
  const [follow, setFollow] = useState(null);
  const [counts, setCounts] = useState({ followers: 0, following: 0 });
  const [loading, setLoading] = useState(true);
  const [likes, setLikes] = useState([]);
  const [repostMap, setRepostMap] = useState({});

  const load = async () => {
    const current = await base44.auth.me();
    setMe(current);
    const users = await base44.entities.User.list();
    const target = id === current.id ? current : users.find((u) => u.id === id);
    setProfile(target || null);
    const [p, followers, following, myLikes, myPosts] = await Promise.all([
      base44.entities.Post.filter({ author_id: id }, "-created_date", 100),
      base44.entities.Follow.filter({ following_id: id }),
      base44.entities.Follow.filter({ follower_id: id }),
      base44.entities.Like.filter({ user_id: current.id }),
      base44.entities.Post.filter({ author_id: current.id }, "-created_date", 200),
    ]);
    const visible = target?.is_private && id !== current.id && !followers.find((f) => f.follower_id === current.id) ? [] : p.filter((x) => !x.is_hidden);
    setPosts(visible.filter((x) => !x.parent_id && !x.repost_of_id));
    setReplies(visible.filter((x) => x.parent_id));
    setReposts(visible.filter((x) => x.repost_of_id));
    setCounts({ followers: followers.length, following: following.length });
    setFollow(followers.find((f) => f.follower_id === current.id) || null);
    setLikes(myLikes);
    const rmap = {};
    myPosts.forEach((x) => { if (x.repost_of_id) rmap[x.repost_of_id] = x.id; });
    setRepostMap(rmap);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const toggleFollow = async () => {
    if (follow) await base44.entities.Follow.delete(follow.id);
    else await base44.entities.Follow.create({ follower_id: me.id, following_id: id });
    load();
  };

  const toggleLike = async (target) => {
    const existing = likes.find((l) => l.post_id === target.id);
    if (existing) {
      await base44.entities.Like.delete(existing.id);
      await base44.entities.Post.update(target.id, { likes_count: Math.max(0, (target.likes_count || 0) - 1) });
    } else {
      await base44.entities.Like.create({ post_id: target.id, user_id: me.id });
      await base44.entities.Post.update(target.id, { likes_count: (target.likes_count || 0) + 1 });
    }
    load();
  };

  if (loading) return <div className="grid h-64 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>;
  if (!profile) return <p className="py-20 text-center text-sm text-white/40">Profil bulunamadı.</p>;

  const isPrivate = profile.is_private && me.id !== profile.id && !follow;
  const isAdmin = profile.role === "admin";
  const name = profile.display_name || profile.full_name || profile.email;
  const handle = profile.handle || (profile.email || "").split("@")[0];

  const tabCls = "rounded-full data-[state=active]:bg-white data-[state=active]:text-black text-white/60 text-xs px-3 py-1.5";

  return (
    <div>
      <div className="px-6 py-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className={`font-display text-2xl font-semibold tracking-tight ${isAdmin ? "text-rose-400" : "text-white"}`}>{name}</h1>
              <AuthorBadge role={profile.role} verified={profile.is_verified} />
              {profile.is_private && <Lock className="h-4 w-4 text-white/40" />}
            </div>
            <p className="mt-1 text-sm text-white/40">@{handle}</p>
            {profile.bio && <p className="mt-3 text-sm text-white/70">{profile.bio}</p>}
            <p className="mt-4 text-xs text-white/40">{counts.followers} takipçi · {counts.following} takip</p>
          </div>
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <div className="grid h-16 w-16 place-items-center rounded-full bg-white/10 text-xl text-white/60">{name.charAt(0).toUpperCase()}</div>
          )}
        </div>
        <div className="mt-6 flex gap-2">
          {me?.id === profile.id ? (
            <Link to="/settings" className="flex-1">
              <Button variant="outline" className="w-full rounded-full border-white/20 bg-transparent text-white hover:bg-white/10">
                <Settings className="mr-1.5 h-4 w-4" /> Profili düzenle
              </Button>
            </Link>
          ) : (
            <>
              <Button onClick={toggleFollow} className={`flex-1 rounded-full ${follow ? "bg-transparent border border-white/20 text-white hover:bg-white/10" : "bg-white text-black hover:bg-white/85"}`}>
                {follow ? "Takibi bırak" : profile.is_private ? "Takip iste" : "Takip et"}
              </Button>
              <Link to={`/messages/${profile.id}`} className="flex-1">
                <Button variant="outline" className="w-full rounded-full border-white/20 bg-transparent text-white hover:bg-white/10">
                  <MessageCircle className="mr-1.5 h-4 w-4" /> Mesaj
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>

      {isPrivate ? (
        <div className="border-t border-white/[0.07] py-20 text-center">
          <Lock className="mx-auto h-8 w-8 text-white/30" />
          <p className="mt-3 text-sm text-white/40">Bu hesap gizli. Gönderileri görmek için takip iste gönder.</p>
        </div>
      ) : (
        <Tabs defaultValue="posts" className="border-t border-white/[0.07]">
          <TabsList className="w-full justify-around rounded-none border-b border-white/[0.07] bg-transparent p-0">
            <TabsTrigger value="posts" className={tabCls}>Gönderiler</TabsTrigger>
            <TabsTrigger value="replies" className={tabCls}>Yanıtlar</TabsTrigger>
            <TabsTrigger value="reposts" className={tabCls}>Repostlar</TabsTrigger>
          </TabsList>
          <TabsContent value="posts">{posts.map((p) => <PostCard key={p.id} post={p} user={me} liked={!!likes.find((l) => l.post_id === p.id)} onLike={toggleLike} myRepostId={repostMap[p.id]} onRepostChange={load} onChange={load} onDelete={load} />)}{posts.length === 0 && <p className="py-16 text-center text-sm text-white/35">Gönderi yok.</p>}</TabsContent>
          <TabsContent value="replies">{replies.map((p) => <PostCard key={p.id} post={p} user={me} liked={!!likes.find((l) => l.post_id === p.id)} onLike={toggleLike} myRepostId={repostMap[p.id]} onRepostChange={load} onChange={load} onDelete={load} />)}{replies.length === 0 && <p className="py-16 text-center text-sm text-white/35">Yanıt yok.</p>}</TabsContent>
          <TabsContent value="reposts">{reposts.map((p) => <PostCard key={p.id} post={p} user={me} liked={!!likes.find((l) => l.post_id === p.id)} onLike={toggleLike} myRepostId={repostMap[p.id]} onRepostChange={load} onChange={load} onDelete={load} />)}{reposts.length === 0 && <p className="py-16 text-center text-sm text-white/35">Repost yok.</p>}</TabsContent>
        </Tabs>
      )}
    </div>
  );
}