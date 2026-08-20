import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const REASONS = [
  "Spam",
  "Nefret söylemi",
  "Taciz veya şiddet",
  "Yanlış bilgi",
  "Uygunsuz içerik",
  "Diğer",
];

export default function ReportDialog({ post, user, open, onClose }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    await base44.entities.Report.create({
      post_id: post.id,
      post_content: post.content,
      author_name: post.author_name,
      reporter_id: user.id,
      reporter_name: user.full_name || user.email,
      reason,
      status: "pending",
    });
    setBusy(false);
    setDone(true);
  };

  const close = () => { setDone(false); setReason(REASONS[0]); onClose(); };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="border-white/10 bg-zinc-900 text-white">
        <DialogHeader>
          <DialogTitle>{done ? "Teşekkürler" : "Gönderiyi şikayet et"}</DialogTitle>
        </DialogHeader>
        {done ? (
          <p className="text-sm text-white/70">Şikayetin alındı. Yönetim ekibi inceleyecek.</p>
        ) : (
          <div className="space-y-2">
            {REASONS.map((r) => (
              <button
                key={r}
                onClick={() => setReason(r)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm transition-colors ${reason === r ? "border-white/40 bg-white/10" : "border-white/10 hover:bg-white/5"}`}
              >
                {r}
                <span className={`h-4 w-4 rounded-full border ${reason === r ? "border-white bg-white" : "border-white/30"}`} />
              </button>
            ))}
          </div>
        )}
        <DialogFooter>
          {!done && <Button onClick={submit} disabled={busy} className="rounded-full bg-white text-black hover:bg-white/85">{busy ? "Gönderiliyor..." : "Şikayet et"}</Button>}
          <Button onClick={close} variant="outline" className="rounded-full border-white/20 bg-transparent text-white hover:bg-white/10">{done ? "Kapat" : "Vazgeç"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}