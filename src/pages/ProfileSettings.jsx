import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2, Camera } from "lucide-react";

export default function ProfileSettings() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ displayName: "", handle: "", bio: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pwd, setPwd] = useState({ current: "", new: "" });
  const [pwdMsg, setPwdMsg] = useState("");

  useEffect(() => {
    fetch("/api/me").then((response) => response.json()).then((u) => {
      setUser(u);
      setForm({
        displayName: u.name || "",
        handle: u.username || "",
        bio: u.bio || "",
        email: u.email || "",
      });
      setLoading(false);
    });
  }, []);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setForm((f) => ({ ...f, avatar_url: URL.createObjectURL(file) }));
    setBusy(false);
  };

  const save = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Profil güncellenemedi.");
      setUser(result);
      setBusy(false);
      navigate(-1);
    } catch (error) {
      setPwdMsg(error.message);
      setBusy(false);
    }
  };

  const changePassword = async () => {
    setPwdMsg("");
    if (!pwd.current || !pwd.new) { setPwdMsg("Tüm alanları doldurun"); return; }
    if (pwd.new.length < 6) { setPwdMsg("Yeni şifre en az 6 karakter olmalı"); return; }
    setBusy(true);
    try {
      setPwdMsg("Şifre güncelleme bir sonraki sürümde eklenecek.");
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
                {(form.displayName || "?").charAt(0).toUpperCase()}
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
           <Input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} className={inputCls} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-widest text-white/40">Kullanıcı adı</Label>
          <Input value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value.toLowerCase().replace(/\s/g, "") })} className={inputCls} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs uppercase tracking-widest text-white/40">Biyografi</Label>
          <Input value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className={inputCls} />
        </div>
         <div className="space-y-1.5">
           <Label className="text-xs uppercase tracking-widest text-white/40">E-posta</Label>
           <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} required />
           <p className="text-xs text-white/30">E-posta değişikliği doğrulama gerektirmeden kaydedilir.</p>
         </div>

        <Button onClick={save} disabled={busy} className="w-full rounded-full bg-white text-black hover:bg-white/85">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Kaydet"}
        </Button>

        <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
           <Label className="text-xs uppercase tracking-widest text-white/40">Hesap</Label>
           <div className="text-sm text-white/70">{user.email}</div>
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