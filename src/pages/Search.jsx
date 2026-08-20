import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import PostCard from "@/components/posts/PostCard";
import AuthorBadge from "@/components/posts/AuthorBadge";
import { Lock } from "lucide-react";

export default function Search() {
  const [q, setQ] = useState("");
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [me, setMe] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setMe);
    base44.entities.User.list().then(setUsers);
    base44.entities.Post.list("-created_date", 100).then((p) => setPosts(p.filter((x) => !x.is_hidden)));
  }, []);

  const term = q.trim().toLowerCase();
  const foundUsers = term ? users.filter((u) => `${u.display_name || ""} ${u.full_name || ""} ${u.email || ""} ${u.handle || ""}`.toLowerCase().includes(term)) : users.slice(0, 10);
  const foundPosts = term ? posts.filter((p) => (p.content || "").toLowerCase().includes(term)) : [];

  return (
    <div>
      <div className="px-5 py-4">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ara" className="rounded-full border-white/10 bg-white/[0.05] text-white placeholder:text-white/30" />
      </div>
      <div className="border-t border-white/[0.07]">
        {foundUsers.map((u) => {
          const name = u.display_name || u.full_name || u.email;
          return (
            <Link key={u.id} to={`/profile/${u.id}`} className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
              {u.avatar_url ? (
                <img src={u.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-sm text-white/60">{name.charAt(0).toUpperCase()}</div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className={`truncate text-sm font-medium ${u.role === "admin" ? "text-rose-400" : "text-white"}`}>{name}</span>
                  <AuthorBadge role={u.role} verified={u.is_verified} />
                  {u.is_private && <Lock className="h-3 w-3 text-white/40" />}
                </div>
                <div className="truncate text-xs text-white/40">@{u.handle || (u.email || "").split("@")[0]}</div>
              </div>
            </Link>
          );
        })}
        {foundPosts.map((p) => <PostCard key={p.id} post={p} user={me} onChange={() => {}} />)}
      </div>
    </div>
  );
}