"use client";

import { Check, CreditCard } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";

const plans = [
  { name: "Free", id: "free", price: "$0", features: ["Demo AI response", "Basic uploads", "Personal analytics"] },
  { name: "Starter", id: "starter", price: "$19", features: ["Live AI generation", "Higher upload limits", "Email support"] },
  { name: "Pro", id: "pro", price: "$49", features: ["Team usage", "Priority generation", "Advanced analytics"] },
];

export default function PricingPage() {
  async function checkout(plan: string) {
    if (plan === "free") return;
    const result = await api<{ checkout_url: string }>("/api/billing/checkout", {
      method: "POST",
      body: JSON.stringify({
        plan,
        success_url: `${window.location.origin}/dashboard`,
        cancel_url: `${window.location.origin}/pricing`,
      }),
    });
    window.location.href = result.checkout_url;
  }

  return (
    <AppShell>
      <div className="topbar">
        <div>
          <h1>Pricing</h1>
          <p className="muted">Stripe checkout is enabled when price IDs are configured.</p>
        </div>
      </div>
      <section className="plans">
        {plans.map((plan) => (
          <article className="card" key={plan.id}>
            <h2>{plan.name}</h2>
            <p><strong style={{ fontSize: 34 }}>{plan.price}</strong><span className="muted"> / month</span></p>
            <div className="list">
              {plan.features.map((feature) => (
                <div className="row" key={feature}><span>{feature}</span><Check size={18} color="var(--brand)" /></div>
              ))}
            </div>
            <button className="button" style={{ marginTop: 18 }} onClick={() => checkout(plan.id)}>
              <CreditCard size={18} /> Choose {plan.name}
            </button>
          </article>
        ))}
      </section>
    </AppShell>
  );
}
