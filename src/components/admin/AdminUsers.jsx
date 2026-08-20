import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ShieldCheck, ShieldOff, Ban, Check, BadgeCheck, Pencil, Trash2 } from "lucide-react";
import AuthorBadge from "@/components/posts/AuthorBadge";

export default function AdminUsers({ users, reload }) {
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);

  const list = users.filter((u) =>
    `${u.display_name || ""} ${u.full_name || ""} ${u.email || ""}`.toLowerCase().includes(q.toLowerCase())
  );

  const setRole = async (u, role) => { await base44.entities.User.update(u.id, { role }); reload(); };
  const toggleBan = async (u) => { await base44.entities.User.update(u.id, { is_banned: !u.is_banned }); reload(); };
  const toggleVerified = async (u) => { await base44.entities.User.update(u.id, { is_verified: !u.is_verified }); reload(); };
  const remove = async (u) => {
    if (!confirm(`${u.display_name || u.full_name || u.email} kullanıcısını silmek istediğinize emin misiniz?`)) return;
    await base44.entities.User.delete(u.id);
    reload();
  };
  const saveEdit = async () => {
    setBusy(true);
    await base44.entities.User.update(edit.id, {
      display_name: edit.display_name,
      handle: edit.handle,
      bio: edit.bio,
    });
    setBusy(false);
    setEdit(null);
    reload();
  };

  const inputCls = "rounded-xl border-white/10 bg-white/[0.04] text-white placeholder:text-white/30";

  return (
    <div className="space-y-3">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kullanıcı ara" className="rounded-full border-white/10 bg-white/[0.04] text-white placeholder:text-white/30" />
      {list.map((u) => {
        const name = u.display_name || u.full_name || u.email;
        return (
          <div key={u.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`truncate text-sm font-medium ${u.role === "admin" ? "text-rose-400" : "text-white"}`}>{name}</span>
                  <AuthorBadge role={u.role} verified={u.is_verified} />
                </div>
                <div className="truncate text-xs text-white/40">{u.email}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${u.role === "admin" ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 text-white/50"}`}>{u.role || "user"}</span>
                {u.is_banned && <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-300">yasaklı</span>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {u.role === "admin" ? (
                <Button size="sm" variant="outline" onClick={() => setRole(u, "user")} className="rounded-full border-white/15 bg-transparent text-white/80 hover:bg-white/10">
                  <ShieldOff className="mr-1 h-3.5 w-3.5" /> Yöneticiliği al
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setRole(u, "admin")} className="rounded-full border-white/15 bg-transparent text-white/80 hover:bg-white/10">
                  <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Yönetici yap
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => toggleVerified(u)} className="rounded-full border-white/15 bg-transparent text-sky-300 hover:bg-sky-500/10">
                <BadgeCheck className="mr-1 h-3.5 w-3.5" /> {u.is_verified ? "Rozeti kaldır" : "Mavi tik ver"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEdit({ ...u })} className="rounded-full border-white/15 bg-transparent text-white/80 hover:bg-white/10">
                <Pencil className="mr-1 h-3.5 w-3.5" /> Düzenle
              </Button>
              <Button size="sm" variant="outline" onClick={() => toggleBan(u)} className="rounded-full border-white/15 bg-transparent text-white/80 hover:bg-white/10">
                {u.is_banned ? <><Check className="mr-1 h-3.5 w-3.5" /> Yasağı kaldır</> : <><Ban className="mr-1 h-3.5 w-3.5" /> Yasakla</>}
              </Button>
              <Button size="sm" variant="outline" onClick={() => remove(u)} className="rounded-full border-white/15 bg-transparent text-rose-300 hover:bg-rose-500/10">
                <Trash2 className="mr-1 h-3.5 w-3.5" /> Sil
              </Button>
            </div>
          </div>
        );
      })}
      {list.length === 0 && <p className="py-10 text-center text-sm text-white/35">Kullanıcı bulunamadı.</p>}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="border-white/10 bg-zinc-900 text-white">
          <DialogHeader><DialogTitle>Kullanıcıyı düzenle</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-widest text-white/40">Ad</Label>
                <Input value={edit.display_name || ""} onChange={(e) => setEdit({ ...edit, display_name: e.target.value })} className={inputCls} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-widest text-white/40">Kullanıcı adı</Label>
                <Input value={edit.handle || ""} onChange={(e) => setEdit({ ...edit, handle: e.target.value })} className={inputCls} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-widest text-white/40">Biyografi</Label>
                <Input value={edit.bio || ""} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} className={inputCls} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-widest text-white/40">E-posta</Label>
                <Input value={edit.email || ""} disabled className={inputCls + " opacity-50"} />
                <p className="text-xs text-white/30">E-posta platform tarafından değiştirilemez.</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={saveEdit} disabled={busy} className="rounded-full bg-white text-black hover:bg-white/85">{busy ? "Kaydediliyor..." : "Kaydet"}</Button>
            <Button onClick={() => setEdit(null)} variant="outline" className="rounded-full border-white/20 bg-transparent text-white hover:bg-white/10">Vazgeç</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}