import React, { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, ImagePlus, ArrowLeft } from "lucide-react";

export default function Conversation() {
  const { userId } = useParams();
  const [me, setMe] = useState(null);
  const [other, setOther] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  const load = async () => {
    const current = await base44.auth.me();
    setMe(current);
    const users = await base44.entities.User.list();
    setOther(users.find((u) => u.id === userId));
    const all = await base44.entities.Message.list("-created_date", 500);
    const conv = all
      .filter((m) =>
        !m.is_request &&
        ((m.sender_id === current.id && m.receiver_id === userId) || (m.sender_id === userId && m.receiver_id === current.id))
      )
      .sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
    setMessages(conv);
    // mark received as read
    conv.filter((m) => m.receiver_id === current.id && !m.read).forEach((m) => base44.entities.Message.update(m.id, { read: true }));
  };

  useEffect(() => { load(); }, [userId]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !me) return;
    setBusy(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    await send(file_url, "image", "");
    setBusy(false);
    e.target.value = "";
  };

  const send = async (media_url, media_type, body) => {
    const isPrivate = other?.is_private;
    const followers = await base44.entities.Follow.filter({ following_id: other?.id });
    const accepted = followers.find((f) => f.follower_id === me.id);
    const isRequest = isPrivate && !accepted;
    await base44.entities.Message.create({
      sender_id: me.id,
      receiver_id: userId,
      text: body,
      media_url: media_url || undefined,
      media_type: media_type || undefined,
      is_request: isRequest,
      read: false,
    });
    setText("");
    load();
  };

  const submit = () => {
    if (!text.trim() || busy) return;
    send("", "", text.trim());
  };

  if (!me || !other) return <div className="grid h-64 place-items-center"><div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white/60" /></div>;

  return (
    <div className="flex h-[calc(100vh-9rem)] flex-col">
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
        <Link to="/messages"><ArrowLeft className="h-5 w-5 text-white/60" /></Link>
        {other.avatar_url ? (
          <img src={other.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <div className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white/60">{(other.display_name || other.full_name || "?").charAt(0).toUpperCase()}</div>
        )}
        <Link to={`/profile/${other.id}`} className="text-sm font-medium text-white">{other.display_name || other.full_name || other.email}</Link>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {messages.map((m) => {
          const mine = m.sender_id === me.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-white text-black" : "bg-white/10 text-white"}`}>
                {m.media_url && (m.media_type === "video" ? (
                  <video src={m.media_url} controls className="mb-1 max-h-48 rounded-lg" />
                ) : (
                  <img src={m.media_url} alt="" className="mb-1 max-h-48 rounded-lg" />
                ))}
                {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="flex items-center gap-2 border-t border-white/[0.07] px-3 py-3">
        <label className="cursor-pointer text-white/40 hover:text-white">
          <ImagePlus className="h-5 w-5" />
          <input type="file" accept="image/*" className="hidden" onChange={sendImage} />
        </label>
        <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} placeholder="Mesaj yaz" className="rounded-full border-white/10 bg-white/[0.05] text-white placeholder:text-white/30" />
        <Button onClick={submit} size="icon" className="rounded-full bg-white text-black hover:bg-white/85">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}