import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { MessageCircle } from "lucide-react";

export default function DirectMessages() {
  const [me, setMe] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const current = await base44.auth.me();
      setMe(current);
      const msgs = await base44.entities.Message.list("-created_date", 200);
      const visible = msgs.filter((m) => !m.is_request);
      const map = new Map();
      visible.forEach((m) => {
        const other = m.sender_id === current.id ? m.receiver_id : m.sender_id;
        if (!map.has(other)) map.set(other, m);
      });
      const users = await base44.entities.User.list();
      const convos = Array.from(map.entries()).map(([otherId, last]) => {
        const u = users.find((x) => x.id === otherId);
        return { id: otherId, name: u?.display_name || u?.full_name || u?.email || "kullanıcı", avatar: u?.avatar_url, last };
      });
      setConversations(convos);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="grid h-64 place-items-center"><div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white/60" /></div>;

  return (
    <div>
      <h1 className="px-5 py-5 font-display text-xl font-semibold tracking-tight">Mesajlar</h1>
      <div className="border-t border-white/[0.07]">
        {conversations.map((c) => (
          <Link key={c.id} to={`/messages/${c.id}`} className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4 hover:bg-white/[0.03]">
            {c.avatar ? (
              <img src={c.avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
            ) : (
              <div className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white/60">{c.name.charAt(0).toUpperCase()}</div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-white">{c.name}</div>
              <div className="truncate text-xs text-white/40">{c.last.text || "Medya"}</div>
            </div>
          </Link>
        ))}
        {conversations.length === 0 && (
          <div className="py-20 text-center">
            <MessageCircle className="mx-auto h-8 w-8 text-white/30" />
            <p className="mt-3 text-sm text-white/35">Henüz mesaj yok.</p>
          </div>
        )}
      </div>
    </div>
  );
}