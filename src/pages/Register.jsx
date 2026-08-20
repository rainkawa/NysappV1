import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Mail, Lock, User, Loader2 } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ displayName: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("Şifreler eşleşmiyor.");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Kayıt oluşturulamadı.");
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout icon={UserPlus} title="Nysapp'e katıl" subtitle="Yeni hesabını birkaç saniyede oluştur">
      {error && <div className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="displayName">Ad soyad</Label><div className="relative"><User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="displayName" placeholder="Adın soyadın" value={form.displayName} onChange={update("displayName")} className="h-12 pl-10" required /></div></div>
        <div className="space-y-2"><Label htmlFor="email">E-posta</Label><div className="relative"><Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="email" type="email" placeholder="ornek@email.com" value={form.email} onChange={update("email")} className="h-12 pl-10" required /></div></div>
        <div className="space-y-2"><Label htmlFor="password">Şifre</Label><div className="relative"><Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input id="password" type="password" placeholder="En az 6 karakter" value={form.password} onChange={update("password")} className="h-12 pl-10" minLength={6} required /></div></div>
        <div className="space-y-2"><Label htmlFor="confirm">Şifre tekrarı</Label><Input id="confirm" type="password" placeholder="Şifreni tekrar yaz" value={form.confirm} onChange={update("confirm")} className="h-12" required /></div>
        <Button type="submit" className="h-12 w-full font-medium" disabled={loading}>{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Kayıt oluşturuluyor...</> : "Kayıt ol"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">Zaten hesabın var mı? <Link to="/login" className="font-medium text-primary hover:underline">Giriş yap</Link></p>
      <p className="mt-3 text-center text-xs text-muted-foreground">E-posta doğrulaması bu sürümde kapalıdır.</p>
    </AuthLayout>
  );
}