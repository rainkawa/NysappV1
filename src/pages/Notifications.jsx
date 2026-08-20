import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Heart, UserPlus, MessageCircle, Check, X, Inbox } from "lucide-react";

export default function Notifications() {
  const [me, setMe] = useState(null);
  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const current = await base44.auth.me();
    setMe(current);
    const [myPosts, followers, allPosts, likes, allMsgs] = await Promise.all([
      base44.entities.Post.filter({ author_id: current.id }, "-created_date", 100),
      base44.entities.Follow.filter({ following_id: current.id }, "-created_date", 100),
      base44.entities.Post.list("-created_date", 200),
      base44.entities.Like.list("-created_date", 200),
      base44.entities.Message.list("-created_date", 200),
    ]);
    const myPostIds = new Set(myPosts.map((p) => p.id));
    const replies = allPosts.filter((p) => p.parent_id && myPostIds.has(p.parent_id) && p.author_id !== current.id);
    const myLikes = likes.filter((l) => myPostIds.has(l.post_id) && l.user_id !== current.id);
    const users = await base44.entities.User.list();
    const nameOf = (id) => { const u = users.find((x) => x.id === id); return u ? (u.display_name || u.full_name || u.email) : "kullanıcı"; };

    const notifs = [
      ...myLikes.map((l) => ({ type: "like", user_id: l.user_id, name: nameOf(l.user_id), post_id: l.post_id, date: l.created_date })),
      ...replies.map((p) => ({ type: "reply", user_id: p.author_id, name: p.author_name, post_id: p.id, date: p.created_date })),
      ...followers.map((f) => ({ type: "follow", user_id: f.follower_id, name: nameOf(f.follower_id), date: f.created_date })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date));

    const reqs = allMsgs.filter((m) => m.receiver_id === current.id && m.is_request);
    setRequests(reqs.map((r) => ({ ...r, sender_name: nameOf(r.sender_id) })));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const acceptRequest = async (senderId) => {
    const mine = requests.filter((r) => r.sender_id === senderId);
    await Promise.all(mine.map((r) => base44.entities.Message.update(r.id, { is_request: false })));
    load();
  };
  const ignoreRequest = async (senderId) => {
    const mine = requests.filter((r) => r.sender_id === senderId);
    await Promise.all(mine.map((r) => base44.entities.Message.delete(r.id)));
    load();
  };

  if (loading) return <div className="grid h-64 place-items-center"><div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white/60" /></div>;

  const senders = Array.from(new Set(requests.map((r) => r.sender_id)));

  return (
    <div>
      <h1 className="px-5 py-5 font-display text-xl font-semibold tracking-tight">Bildirimler</h1>

      {senders.length > 0 && (
        <div className="border-y border-white/[0.07] bg-white/[0.03]">
          <div className="px-5 py-3 text-xs uppercase tracking-widest text-white/40">Mesaj istekleri</div>
          {senders.map((sid) => {
            const last = requests.find((r) => r.sender_id === sid);
            return (
              <div key={sid} className="flex items-center gap-3 px-5 py-3">
                <Link to={`/messages/${sid}`} className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">{last.sender_name}</div>
                  <div className="truncate text-xs text-white/40">{last.text || "Medya"}</div>
                </Link>
                <button onClick={() => acceptRequest(sid)} className="rounded-full bg-white p-1.5 text-black"><Check className="h-4 w-4" /></button>
                <button onClick={() => ignoreRequest(sid)} className="rounded-full border border-white/20 p-1.5 text-white/70"><X className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-white/[0.07]">
        {items.map((n, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
              {n.type === "like" && <Heart className="h-4 w-4 text-rose-400" />}
              {n.type === "reply" && <MessageCircle className="h-4 w-4 text-white/70" />}
              {n.type === "follow" && <UserPlus className="h-4 w-4 text-sky-400" />}
            </div>
            <Link to={n.type === "follow" ? `/profile/${n.user_id}` : `/post/${n.post_id}`} className="min-w-0 flex-1">
              <span className="text-sm text-white/80"><b>{n.name}</b> {n.type === "like" ? "gönderini beğendi" : n.type === "reply" ? "gönderine yanıt verdi" : "seni takip etmeye başladı"}</span>
            </Link>
          </div>
        ))}
        {items.length === 0 && (
          <div className="py-20 text-center">
            <Inbox className="mx-auto h-8 w-8 text-white/30" />
            <p className="mt-3 text-sm text-white/35">Henüz bildirim yok.</p>
          </div>
        )}
      </div>
    </div>
  );
}