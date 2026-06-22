"use client";

import { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { api, User } from "@/lib/api";

export default function AdminPage() {
  const [stats, setStats] = useState({ users: 0, generations: 0, uploads: 0 });
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api<{ users: number; generations: number; uploads: number }>("/api/admin/analytics"),
      api<User[]>("/api/admin/users"),
    ])
      .then(([analytics, userList]) => {
        setStats(analytics);
        setUsers(userList);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load admin panel"));
  }, []);

  return (
    <AppShell>
      <div className="topbar">
        <div>
          <h1><Shield size={26} /> Admin</h1>
          <p className="muted">Manage users and inspect platform activity.</p>
        </div>
      </div>
      {error ? <div className="card" style={{ color: "var(--danger)" }}>{error}</div> : null}
      <section className="grid">
        <div className="card metric"><span>Users</span><strong>{stats.users}</strong></div>
        <div className="card metric"><span>Generations</span><strong>{stats.generations}</strong></div>
        <div className="card metric"><span>Uploads</span><strong>{stats.uploads}</strong></div>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h2>Users</h2>
        <div className="list">
          {users.map((user) => (
            <div className="row" key={user.id}>
              <div>
                <strong>{user.email}</strong>
                <p className="muted">{user.role} · {user.plan} · {user.subscription_status}</p>
              </div>
              <span className="muted">{new Date(user.created_at).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
