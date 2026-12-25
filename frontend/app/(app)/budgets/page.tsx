"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useCurrency } from "@/lib/useCurrency";
import { money, monthLabel } from "@/lib/format";
import type { Budget, Category } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

export default function BudgetsPage() {
  const currency = useCurrency();
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(12);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();
    setYear(now.getFullYear());
    setMonth(now.getMonth() + 1);
  }, []);

  const load = useCallback(() => {
    Promise.all([
      api<Budget[]>(`/api/budgets?year=${year}&month=${month}`),
      api<Category[]>("/api/categories"),
    ]).then(([items, cats]) => {
      setBudgets(items);
      const expense = cats.filter((item) => item.kind === "Expense");
      setCategories(expense);
      setCategoryId((current) => current || expense[0]?.id || "");
    }).catch((err) => setError(err.message));
  }, [year, month]);
  useRefresh(load);

  const totals = useMemo(() => ({
    budgeted: budgets.reduce((sum, item) => sum + item.amount, 0),
    spent: budgets.reduce((sum, item) => sum + item.spent, 0),
  }), [budgets]);

  async function save(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/budgets", {
        method: "POST",
        body: JSON.stringify({ categoryId, year, month, amount: Number(amount) }),
      });
      setAmount("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the budget.");
    }
  }

  return (
    <div className="space-y-5 fade-up">
      <section className="card flex flex-col gap-4 p-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="muted text-sm">Monthly plan</p>
          <h2 className="text-2xl font-semibold">{monthLabel(year, month)}</h2>
        </div>
        <div className="flex gap-3">
          <select className="field" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2026, i, 1).toLocaleString("en", { month: "long" })}</option>)}
          </select>
          <input className="field w-28" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        <article className="card p-5"><p className="muted text-sm">Budgeted</p><p className="mt-2 text-2xl font-semibold">{money(totals.budgeted, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Spent</p><p className="mt-2 text-2xl font-semibold">{money(totals.spent, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Left to spend</p><p className="mt-2 text-2xl font-semibold">{money(totals.budgeted - totals.spent, currency)}</p></article>
      </section>
      <section className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
        <form onSubmit={save} className="card p-5">
          <h2 className="text-lg font-semibold">Set a category limit</h2>
          <select className="field mt-4" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.groupName} · {item.name}</option>)}
          </select>
          <input className="field mt-3" type="number" min="0" step="0.01" placeholder="Monthly amount" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
          <button className="btn btn-primary mt-4 w-full">Save budget</button>
        </form>
        <div className="space-y-3">
          {budgets.map((budget) => {
            const pct = budget.amount <= 0 ? 0 : Math.min(120, (budget.spent / budget.amount) * 100);
            return (
              <article key={budget.id} className="card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{budget.categoryName}</p>
                    <p className="muted text-sm">{budget.groupName}</p>
                  </div>
                  <p>{money(budget.remaining, currency)} left</p>
                </div>
                <div className="progress mt-4"><span style={{ width: `${Math.min(pct, 100)}%`, background: budget.remaining < 0 ? "#fb7185" : budget.categoryColor }} /></div>
                <p className="muted mt-2 text-sm">{money(budget.spent, currency)} of {money(budget.amount, currency)}</p>
              </article>
            );
          })}
          {budgets.length === 0 ? <p className="muted">No budgets for this month yet.</p> : null}
        </div>
      </section>
    </div>
  );
}
