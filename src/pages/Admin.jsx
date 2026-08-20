import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminStats from "@/components/admin/AdminStats";
import AdminUsers from "@/components/admin/AdminUsers";
import AdminPosts from "@/components/admin/AdminPosts";
import AdminReports from "@/components/admin/AdminReports";
import AdminEmail from "@/components/admin/AdminEmail";
import AdminSettings from "@/components/admin/AdminSettings";
import { Loader2 } from "lucide-react";

export default function Admin() {
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [reports, setReports] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const current = await base44.auth.me();
    setMe(current);
    if (current.role !== "admin") return setLoading(false);
    const [u, p, cfg, rep] = await Promise.all([
      base44.entities.User.list("-created_date", 200),
      base44.entities.Post.list("-created_date", 200),
      base44.entities.AppSetting.list("-created_date", 1),
      base44.entities.Report.list("-created_date", 200),
    ]);
    setUsers(u); setPosts(p); setSettings(cfg[0] || null); setReports(rep);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  if (loading) return <div className="grid h-64 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-white/40" /></div>;
  if (me?.role !== "admin") return <p className="py-24 text-center text-sm text-white/40">Bu alana yalnızca yöneticiler erişebilir.</p>;

  const pendingReports = reports.filter((r) => r.status === "pending").length;
  const tabCls = "rounded-full data-[state=active]:bg-white data-[state=active]:text-black text-white/60 text-xs px-3";

  return (
    <div className="px-5 py-6">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-rose-400">Yönetim Paneli</h1>
      <p className="mt-1 text-sm text-white/40">Uygulama, kullanıcılar ve içerikler</p>
      <Tabs defaultValue="stats" className="mt-6">
        <TabsList className="w-full justify-between rounded-full border border-white/10 bg-white/[0.04] p-1">
          <TabsTrigger value="stats" className={tabCls}>Özet</TabsTrigger>
          <TabsTrigger value="users" className={tabCls}>Kullanıcılar</TabsTrigger>
          <TabsTrigger value="posts" className={tabCls}>İçerikler</TabsTrigger>
          <TabsTrigger value="reports" className={tabCls}>Şikayetler{pendingReports > 0 && ` (${pendingReports})`}</TabsTrigger>
          <TabsTrigger value="email" className={tabCls}>E-posta</TabsTrigger>
          <TabsTrigger value="settings" className={tabCls}>Ayarlar</TabsTrigger>
        </TabsList>
        <TabsContent value="stats" className="mt-5"><AdminStats users={users} posts={posts} /></TabsContent>
        <TabsContent value="users" className="mt-5"><AdminUsers users={users} reload={load} /></TabsContent>
        <TabsContent value="posts" className="mt-5"><AdminPosts posts={posts} reload={load} /></TabsContent>
        <TabsContent value="reports" className="mt-5"><AdminReports reports={reports} posts={posts} reload={load} /></TabsContent>
        <TabsContent value="email" className="mt-5"><AdminEmail /></TabsContent>
        <TabsContent value="settings" className="mt-5"><AdminSettings settings={settings} reload={load} /></TabsContent>
      </Tabs>
    </div>
  );
}