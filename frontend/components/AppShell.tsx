"use client";

import Link from "next/link";
import { BarChart3, Bot, CreditCard, LayoutDashboard, Shield, UploadCloud } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <Bot size={24} />
          <span>AI SaaS</span>
        </div>
        <nav className="nav">
          <Link href="/dashboard"><LayoutDashboard size={18} />Dashboard</Link>
          <Link href="/dashboard/uploads"><UploadCloud size={18} />Uploads</Link>
          <Link href="/pricing"><CreditCard size={18} />Pricing</Link>
          <Link href="/admin"><Shield size={18} />Admin</Link>
          <Link href="/dashboard"><BarChart3 size={18} />Analytics</Link>
        </nav>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
