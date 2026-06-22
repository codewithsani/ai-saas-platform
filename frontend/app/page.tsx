"use client";

import { useState } from "react";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";
import { api } from "@/lib/api";

export default function Home() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("password123");
  const [fullName, setFullName] = useState("Admin User");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { email, password } : { email, password, full_name: fullName };
      const data = await api<{ access_token: string }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      window.localStorage.setItem("token", data.access_token);
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to continue");
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h1>AI SaaS Platform</h1>
        <p className="muted">Sign in or create the first admin account.</p>
        {mode === "register" && (
          <div className="field">
            <label>Full name</label>
            <input className="input" value={fullName} onChange={(event) => setFullName(event.target.value)} />
          </div>
        )}
        <div className="field">
          <label>Email</label>
          <input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div className="field">
          <label>Password</label>
          <input className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </div>
        {error && <p style={{ color: "var(--danger)" }}>{error}</p>}
        <button className="button" type="submit">
          {mode === "login" ? <LogIn size={18} /> : <UserPlus size={18} />}
          {mode === "login" ? "Log in" : "Create account"}
          <ArrowRight size={18} />
        </button>
        <button
          className="button secondary"
          type="button"
          style={{ marginLeft: 10 }}
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? "Register" : "Use login"}
        </button>
      </form>
    </div>
  );
}
