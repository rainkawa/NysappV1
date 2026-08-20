import React from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { Home, Search, Bell, MessageCircle, User as UserIcon, ShieldCheck, LogOut, BadgeCheck } from "lucide-react";
import AuthorBadge from "@/components/posts/AuthorBadge";
import { useAuth } from "@/lib/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const items = [
    { to: "/", icon: Home },
    { to: "/search", icon: Search },
    { to: "/notifications", icon: Bell },
    { to: "/messages", icon: MessageCircle },
    { to: user ? `/profile/${user.id}` : "/", icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.07] bg-black/80 px-5 py-3 backdrop-blur-xl">
        <Link to="/" className="flex items-center gap-1.5 font-display text-lg font-semibold tracking-tight">
          Nysapp
          {user?.role === "admin" && <AuthorBadge role="admin" />}
        </Link>
        <div className="flex items-center gap-2">
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/80 transition-colors hover:bg-white/10"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Yönetim Paneli
            </Link>
          )}
          <button onClick={() => logout()} className="p-2 text-white/40 hover:text-white">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-lg pb-24">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-white/[0.07] bg-black/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center justify-around px-4 py-3">
          {items.map(({ to, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link key={to} to={to} className="p-2">
                <Icon className={`h-6 w-6 transition-colors ${active ? "text-white" : "text-white/35"}`} />
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}