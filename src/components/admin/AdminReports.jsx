import React from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Check, Eye, EyeOff } from "lucide-react";

export default function AdminReports({ reports, posts, reload }) {
  const resolve = async (r) => {
    await base44.entities.Report.update(r.id, { status: "resolved" });
    reload();
  };
  const hidePost = async (r) => {
    const post = posts.find((p) => p.id === r.post_id);
    if (post) await base44.entities.Post.update(post.id, { is_hidden: true });
    await base44.entities.Report.update(r.id, { status: "resolved" });
    reload();
  };

  const pending = reports.filter((r) => r.status === "pending");

  return (
    <div className="space-y-3">
      {pending.length === 0 && <p className="py-10 text-center text-sm text-white/35">Bekleyen şikayet yok.</p>}
      {pending.map((r) => (
        <div key={r.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/50">Şikayet eden: {r.reporter_name}</span>
            <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-300">{r.reason}</span>
          </div>
          <p className="mt-2 line-clamp-3 text-sm text-white/85">{r.post_content}</p>
          <div className="mt-1 text-xs text-white/40">Gönderi sahibi: {r.author_name}</div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => hidePost(r)} className="rounded-full border-white/15 bg-transparent text-amber-300 hover:bg-amber-500/10">
              <EyeOff className="mr-1 h-3.5 w-3.5" /> Gönderiyi gizle
            </Button>
            <Button size="sm" variant="outline" onClick={() => resolve(r)} className="rounded-full border-white/15 bg-transparent text-white/80 hover:bg-white/10">
              <Check className="mr-1 h-3.5 w-3.5" /> Çözüldü
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}