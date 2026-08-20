import React from "react";
import { ShieldCheck, BadgeCheck } from "lucide-react";

export default function AuthorBadge({ role, verified, className = "" }) {
  if (role === "admin") return <ShieldCheck className={`h-4 w-4 text-emerald-400 ${className}`} />;
  if (verified) return <BadgeCheck className={`h-4 w-4 text-sky-400 ${className}`} />;
  return null;
}