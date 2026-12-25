"use client";

import { FormEvent, useCallback, useState } from "react";
import { api } from "@/lib/api";
import { useCurrency } from "@/lib/useCurrency";
import { fullDate, money } from "@/lib/format";
import type { Goal } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

export default function GoalsPage() {
  const currency = useCurrency();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("0");
  const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<Goal[]>("/api/goals").then(setGoals).catch((err) => setError(err.message));
  }, []);
  useRefresh(load);

  async function create(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/goals", {
        method: "POST",
        body: JSON.stringify({
          name,
          targetAmount: Number(targetAmount),
          currentAmount: Number(currentAmount),
          targetDate: targetDate || null,
          color: "#A78BFA",
        }),
      });
      setName("");
      setTargetAmount("");
      setCurrentAmount("0");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the goal.");
    }
  }

  async function contribute(id: string) {
    const value = window.prompt("Amount to add (use a negative number to withdraw)");
    if (!value) return;
    await api(`/api/goals/${id}/contribute`, { method: "POST", body: JSON.stringify({ amount: Number(value) }) });
    load();
  }

  async function remove(id: string) {
    await api(`/api/goals/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5 fade-up">
      <section className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
        <form onSubmit={create} className="card p-5">
          <h2 className="text-lg font-semibold">New savings goal</h2>
          <input className="field mt-4" placeholder="Emergency fund, trip, laptop…" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="field mt-3" type="number" min="1" step="0.01" placeholder="Target amount" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} required />
          <input className="field mt-3" type="number" min="0" step="0.01" placeholder="Already saved" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} />
          <input className="field mt-3" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
          <button className="btn btn-primary mt-4 w-full">Create goal</button>
        </form>
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((goal) => (
            <article key={goal.id} className="card p-5">
              <p className="chip">{goal.progress}% funded</p>
              <h3 className="mt-3 text-xl font-semibold">{goal.name}</h3>
              <p className="muted mt-1 text-sm">{goal.targetDate ? `Target ${fullDate(goal.targetDate)}` : "No deadline"}</p>
              <p className="mt-5 text-2xl font-semibold">{money(goal.currentAmount, currency)}</p>
              <p className="muted text-sm">of {money(goal.targetAmount, currency)}</p>
              <div className="progress mt-4"><span style={{ width: `${goal.progress}%`, background: goal.color }} /></div>
              <div className="mt-4 flex gap-3">
                <button className="btn btn-ghost" onClick={() => contribute(goal.id)}>Add money</button>
                <button className="text-sm text-rose-300" onClick={() => remove(goal.id)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
