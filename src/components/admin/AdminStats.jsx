import React from "react";
import { BarChart, Bar, ResponsiveContainer, XAxis, Tooltip } from "recharts";

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="text-3xl font-semibold tracking-tight text-white">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-widest text-white/40">{label}</div>
    </div>
  );
}

export default function AdminStats({ users, posts }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    return {
      gun: d.toLocaleDateString("tr-TR", { weekday: "short" }),
      gonderi: posts.filter((p) => (p.created_date || "").slice(0, 10) === key).length,
    };
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Kullanıcı" value={users.length} />
        <Stat label="Gönderi" value={posts.filter((p) => !p.parent_id).length} />
        <Stat label="Yanıt" value={posts.filter((p) => p.parent_id).length} />
        <Stat label="Gizli içerik" value={posts.filter((p) => p.is_hidden).length} />
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-4 text-sm text-white/60">Son 7 gün paylaşım</div>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days}>
              <XAxis dataKey="gun" stroke="#ffffff40" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 12, color: "#fff" }} />
              <Bar dataKey="gonderi" fill="#ffffff" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}