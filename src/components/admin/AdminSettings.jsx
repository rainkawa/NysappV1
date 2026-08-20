import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

export default function AdminSettings({ settings, reload }) {
  const [form, setForm] = useState({
    app_name: settings?.app_name || "Threads",
    tagline: settings?.tagline || "",
    max_post_length: settings?.max_post_length || 500,
    allow_new_posts: settings?.allow_new_posts !== false,
    maintenance_mode: !!settings?.maintenance_mode,
    announcement: settings?.announcement || "",
  });
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const data = { ...form, max_post_length: Number(form.max_post_length) || 500 };
    if (settings?.id) await base44.entities.AppSetting.update(settings.id, data);
    else await base44.entities.AppSetting.create(data);
    setBusy(false);
    reload();
  };

  const field = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const inputCls = "rounded-xl border-white/10 bg-white/[0.04] text-white placeholder:text-white/30";

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <label className="block text-xs uppercase tracking-widest text-white/40">Uygulama adı</label>
        <Input {...field("app_name")} className={inputCls} />
        <label className="block text-xs uppercase tracking-widest text-white/40">Slogan</label>
        <Input {...field("tagline")} className={inputCls} />
        <label className="block text-xs uppercase tracking-widest text-white/40">Duyuru</label>
        <Input {...field("announcement")} placeholder="Akışın üstünde gösterilir" className={inputCls} />
        <label className="block text-xs uppercase tracking-widest text-white/40">Karakter sınırı</label>
        <Input type="number" {...field("max_post_length")} className={inputCls} />
      </div>
      <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/80">Yeni paylaşımlara izin ver</span>
          <Switch checked={form.allow_new_posts} onCheckedChange={(v) => setForm({ ...form, allow_new_posts: v })} />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-white/80">Bakım modu</span>
          <Switch checked={form.maintenance_mode} onCheckedChange={(v) => setForm({ ...form, maintenance_mode: v })} />
        </div>
      </div>
      <Button onClick={save} disabled={busy} className="w-full rounded-full bg-white text-black hover:bg-white/85">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ayarları kaydet"}
      </Button>
    </div>
  );
}