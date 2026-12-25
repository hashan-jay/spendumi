"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useCurrency } from "@/lib/useCurrency";
import { fullDate, money } from "@/lib/format";
import type { Account, RecurringItem } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

export default function RecurringPage() {
  const currency = useCurrency();
  const [items, setItems] = useState<RecurringItem[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("Expense");
  const [frequency, setFrequency] = useState("Monthly");
  const [nextDueDate, setNextDueDate] = useState("");
  const [accountId, setAccountId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();
    setNextDueDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
  }, []);

  const load = useCallback(() => {
    Promise.all([api<RecurringItem[]>("/api/recurring"), api<Account[]>("/api/accounts")]).then(([list, acc]) => {
      setItems(list);
      setAccounts(acc);
      setAccountId((current) => current || acc[0]?.id || "");
    }).catch((err) => setError(err.message));
  }, []);
  useRefresh(load);

  async function create(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/recurring", {
        method: "POST",
        body: JSON.stringify({ name, amount: Number(amount), type, frequency, nextDueDate, accountId: accountId || null, isActive: true }),
      });
      setName("");
      setAmount("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the recurring item.");
    }
  }

  const monthlyBills = items.filter((item) => item.isActive && item.type === "Expense").reduce((sum, item) => {
    if (item.frequency === "Weekly") return sum + item.amount * 4.33;
    if (item.frequency === "Yearly") return sum + item.amount / 12;
    return sum + item.amount;
  }, 0);

  return (
    <div className="space-y-5 fade-up">
      <section className="grid gap-4 md:grid-cols-2">
        <article className="card p-5"><p className="muted text-sm">Estimated monthly recurring cost</p><p className="mt-2 text-3xl font-semibold">{money(monthlyBills, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Active items</p><p className="mt-2 text-3xl font-semibold">{items.filter((x) => x.isActive).length}</p></article>
      </section>
      <section className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
        <form onSubmit={create} className="card p-5">
          <h2 className="text-lg font-semibold">Track a bill or subscription</h2>
          <input className="field mt-4" placeholder="Rent, Netflix, salary…" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="field mt-3" type="number" min="0.01" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <select className="field" value={type} onChange={(e) => setType(e.target.value)}><option>Expense</option><option>Income</option></select>
            <select className="field" value={frequency} onChange={(e) => setFrequency(e.target.value)}><option>Weekly</option><option>Monthly</option><option>Yearly</option></select>
          </div>
          <input className="field mt-3" type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} />
          <select className="field mt-3" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
          <button className="btn btn-primary mt-4 w-full">Save recurring item</button>
        </form>
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.id} className="card flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="muted text-sm">{item.frequency} · next {fullDate(item.nextDueDate)} · {item.accountName ?? "Any account"}</p>
              </div>
              <div className="flex items-center gap-3">
                <p className={item.type === "Income" ? "text-teal-300" : ""}>{money(item.amount, currency)}</p>
                <button className="btn btn-ghost" onClick={async () => { await api(`/api/recurring/${item.id}/pay`, { method: "POST" }); load(); }}>Mark paid</button>
                <button className="text-sm text-rose-300" onClick={async () => { await api(`/api/recurring/${item.id}`, { method: "DELETE" }); load(); }}>Delete</button>
              </div>
            </article>
          ))}
          {items.length === 0 ? <p className="muted">Add rent, subscriptions, and paydays to see what is coming next.</p> : null}
        </div>
      </section>
    </div>
  );
}
