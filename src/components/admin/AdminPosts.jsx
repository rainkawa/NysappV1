import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Trash2 } from "lucide-react";

export default function AdminPosts({ posts, reload }) {
  const [q, setQ] = useState("");
  const list = posts.filter((p) =>
    `${p.content || ""} ${p.author_name || ""}`.toLowerCase().includes(q.toLowerCase())
  );

  const toggleHide = async (p) => {
    await base44.entities.Post.update(p.id, { is_hidden: !p.is_hidden });
    reload();
  };
  const remove = async (p) => {
    await base44.entities.Post.delete(p.id);
    reload();
  };

  return (
    <div className="space-y-3">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="İçerik ara"
        className="rounded-full border-white/10 bg-white/[0.04] text-white placeholder:text-white/30"
      />
      {list.map((p) => (
        <div key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/50">{p.author_name}{p.parent_id ? " · yanıt" : ""}</span>
            {p.is_hidden && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">gizli</span>}
          </div>
          <p className="mt-2 line-clamp-3 text-sm text-white/85">{p.content}</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => toggleHide(p)} className="rounded-full border-white/15 bg-transparent text-white/80 hover:bg-white/10">
              {p.is_hidden ? <><Eye className="mr-1 h-3.5 w-3.5" /> Göster</> : <><EyeOff className="mr-1 h-3.5 w-3.5" /> Gizle</>}
            </Button>
            <Button size="sm" variant="outline" onClick={() => remove(p)} className="rounded-full border-white/15 bg-transparent text-rose-300 hover:bg-rose-500/10">
              <Trash2 className="mr-1 h-3.5 w-3.5" /> Sil
            </Button>
          </div>
        </div>
      ))}
      {list.length === 0 && <p className="py-10 text-center text-sm text-white/35">İçerik bulunamadı.</p>}
    </div>
  );
}