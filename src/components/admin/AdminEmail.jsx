import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Send, Info } from "lucide-react";

export default function AdminEmail() {
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);

  const send = async () => {
    setMsg(""); setOk(false); setBusy(true);
    try {
      const res = await base44.functions.invoke("sendTestEmail", { to });
      if (res?.data?.ok) { setOk(true); setMsg("Test e-postası gönderildi."); }
      else setMsg(res?.data?.error || "Gönderilemedi");
    } catch (err) {
      setMsg(err.message || "Gönderilemedi");
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <Label className="text-xs uppercase tracking-widest text-white/40">Test e-postası gönder</Label>
        <p className="text-xs text-white/40">E-posta sunucusunun çalıştığını doğrulamak için bir test e-postası gönderin. Dış adreslere gönderim için bağlı bir özel alan adı gerekir; kayıtlı kullanıcılara gönderim her zaman çalışır.</p>
        <div className="flex gap-2">
          <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder="ornek@eposta.com" className="rounded-xl border-white/10 bg-white/[0.04] text-white placeholder:text-white/30" />
          <Button onClick={send} disabled={busy || !to} className="rounded-full bg-white text-black hover:bg-white/85">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Send className="mr-1.5 h-4 w-4" /> Gönder</>}
          </Button>
        </div>
        {msg && <p className={`text-xs ${ok ? "text-emerald-400" : "text-rose-400"}`}>{msg}</p>}
      </div>

      <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center gap-2 text-sm text-white/80"><Info className="h-4 w-4 text-sky-400" /> E-posta doğrulaması</div>
        <p className="text-xs text-white/40">Kayıtta OTP e-postası gönderilip gönderilmemesi platform düzeyinde bir ayardır. Base44 panosundan (Ayarlar → Kimlik Doğrulama) açılıp kapatılır; uygulama içinden doğrudan değiştirilemez. Kapalı olduğunda kayıtta doğrulama e-postası gönderilmez ve kullanıcılar doğrudan giriş yapar.</p>
      </div>
    </div>
  );
}