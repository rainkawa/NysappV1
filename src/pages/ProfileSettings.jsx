import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2, Camera } from "lucide-react";

export default function ProfileSettings() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ display_name: "", handle: "", bio: "", avatar_url: "", is_private: false });
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pwd, setPwd] = useState({ current: "", new: "" });
  const [pwdMsg, setPwdMsg] = useState("");

  useEffect(() => {
    base44.auth.me().then((u) => {
      setUser(u);
      setForm({
        display_name: u.display_name || u.full_name || "",
        handle: u.handle || (u.email || "").split("@")[0],
        bio: u.bio || "",
        avatar_url: u.avatar_url || "",
        is_private: !!u.is_private,
      });
      setLoading(false);
    });
  }, []);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setForm((f) => ({ ...f, avatar_url: file_url }));
    setBusy(false);
  };

  const save = async () => {
    setBusy(true);
    await base44.auth.updateMe({
      display_name: form.display_name,
      handle: form.handle,
      bio: form.bio,
      avatar_url: form.avatar_url,
      is_private: form.is_private,
    });
    setBusy(false);
    navigate(-1);
  };

  const changePassword = async () => {
    setPwdMsg("");
    if (!pwd.current || !pwd.new) { setPwdMsg("Tüm alanları doldurun"); return; }
    if (pwd.new.length < 6) { setPwdMsg("Yeni şifre en az 6 karakter olmalı"); return; }
    setBusy(true);
    try {
      await base44.auth.changePassword({ userId: user.id, currentPassword: pwd.current, newPassword: pwd.new });
      setPwdMsg("Şifre güncellendi");
      setPwd({ current: "", new: "" });
    } catch (err) {
      setPwdMsg(err.message || "Şifre güncellenemedi");
    }
    setBusy(false);
  };

  if (loading) return <div className="grid h-64 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>;

  const inputCls = "rounded-xl border-white/10 bg-white/[0.04] text-white placeholder:text-white/30";

  return (
    <div className="px-5 py-6">
      <h1 className="font-display text-xl font-semibold tracking-tight">Profili düzenle</h1>
      <div className="mt-6 space-y-5">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            {form.avatar_url ? (
              <img src={form.avatar_url} alt="" className="h-20 w-20 rounded-full object-cover" />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-full bg-white/10 text-2xl text-white/60">
                {(form.display_name || "?").charAt(0).toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-1 -right-1 grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white text-black">
              <Camera className="h-4 w-4" />
              <input type="file" accept="image/*" className="hidden" onChange={upload} />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-widest text-white/40">Ad</Label>
          <Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-widest text-white/40">Kullanıcı adı</Label>
          <Input value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value.toLowerCase().replace(/\s/g, "") })} className={inputCls} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-widest text-white/40">Biyografi</Label>
          <Input value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputCls} />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div>
            <div className="text-sm text-white/80">Gizli hesap</div>
            <div className="text-xs text-white/40">Takip istekleri onaylanmadan içeriklerin görülmez.</div>
          </div>
          <Switch checked={form.is_private} onCheckedChange={(v) => setForm({ ...form, is_private: v })} />
        </div>

        <Button onClick={save} disabled={busy} className="w-full rounded-full bg-white text-black hover:bg-white/85">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Kaydet"}
        </Button>

        <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <Label className="text-xs uppercase tracking-widest text-white/40">E-posta</Label>
          <div className="text-sm text-white/70">{user.email}</div>
          <p className="text-xs text-white/30">E-posta adresi platform tarafından değiştirilemez.</p>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <Label className="text-xs uppercase tracking-widest text-white/40">Şifre değiştir</Label>
          <Input type="password" placeholder="Mevcut şifre" value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} className={inputCls} />
          <Input type="password" placeholder="Yeni şifre" value={pwd.new} onChange={(e) => setPwd({ ...pwd, new: e.target.value })} className={inputCls} />
          <Button onClick={changePassword} disabled={busy} variant="outline" className="w-full rounded-full border-white/20 bg-transparent text-white hover:bg-white/10">
            Şifreyi güncelle
          </Button>
          {pwdMsg && <p className="text-xs text-white/60">{pwdMsg}</p>}
        </div>
      </div>
    </div>
  );
}