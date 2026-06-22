"use client";

import { useEffect, useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { api, Generation, User } from "@/lib/api";

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [analytics, setAnalytics] = useState({ generations: 0, uploads: 0 });
  const [prompt, setPrompt] = useState("Write a launch email for an AI-powered SaaS product.");
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    const [me, stats, history] = await Promise.all([
      api<User>("/api/me"),
      api<{ generations: number; uploads: number }>("/api/analytics"),
      api<Generation[]>("/api/ai/generations"),
    ]);
    setUser(me);
    setAnalytics(stats);
    setGenerations(history);
  }

  useEffect(() => {
    load().catch(() => {
      window.location.href = "/";
    });
  }, []);

  async function generate() {
    setLoading(true);
    try {
      const result = await api<Generation>("/api/ai/generate", {
        method: "POST",
        body: JSON.stringify({ prompt }),
      });
      setGenerations([result, ...generations]);
      setAnalytics((current) => ({ ...current, generations: current.generations + 1 }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <div className="topbar">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">{user ? `${user.email} · ${user.plan} plan` : "Loading account"}</p>
        </div>
        <button className="button secondary" onClick={() => { localStorage.removeItem("token"); window.location.href = "/"; }}>
          Sign out
        </button>
      </div>

      <section className="grid">
        <div className="card metric"><span>AI generations</span><strong>{analytics.generations}</strong></div>
        <div className="card metric"><span>Uploaded files</span><strong>{analytics.uploads}</strong></div>
        <div className="card metric"><span>Subscription</span><strong>{user?.subscription_status || "free"}</strong></div>
      </section>

      <section className="two-col">
        <div className="card">
          <h2><Bot size={20} /> Text generation</h2>
          <div className="field">
            <label>Prompt</label>
            <textarea className="textarea" value={prompt} onChange={(event) => setPrompt(event.target.value)} />
          </div>
          <button className="button" onClick={generate} disabled={loading}>
            <Send size={18} /> {loading ? "Generating" : "Generate"}
          </button>
        </div>

        <div className="card">
          <h2><Sparkles size={20} /> Recent output</h2>
          <div className="list">
            {generations.map((item) => (
              <article className="row" key={item.id}>
                <div>
                  <strong>{item.prompt.slice(0, 48)}</strong>
                  <p className="muted">{item.output}</p>
                </div>
              </article>
            ))}
            {!generations.length && <p className="muted">No generations yet.</p>}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
