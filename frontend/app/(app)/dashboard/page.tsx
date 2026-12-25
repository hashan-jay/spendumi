"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "@/lib/api";
import { useCurrency } from "@/lib/useCurrency";
import { money, shortDate } from "@/lib/format";
import type { Dashboard } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

export default function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const currency = useCurrency();

  const load = useCallback(() => {
    api<Dashboard>("/api/dashboard").then(setData).catch((err) => setError(err.message));
  }, []);
  useRefresh(load);

  if (error) return <p className="text-rose-400">{error}</p>;
  if (!data) return <p className="muted">Loading overview…</p>;

  const cards = [
    ["Net worth", data.netWorth, "Assets minus debts"],
    ["Safe to spend", data.safeToSpend, "After budgets and upcoming bills"],
    ["This month in", data.monthIncome, "Income recorded"],
    ["This month out", data.monthExpense, "Spending recorded"],
  ] as const;

  return (
    <div className="space-y-5 fade-up">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, hint]) => (
          <article key={label} className="card p-5">
            <p className="muted text-sm">{label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{money(value, currency)}</p>
            <p className="muted mt-2 text-sm">{hint}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
        <article className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Cash flow</h2>
            <span className="chip">{money(data.monthCashFlow, currency)} this month</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.cashFlow}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="label" stroke="#93a4bb" />
                <YAxis stroke="#93a4bb" />
                <Tooltip />
                <Bar dataKey="income" fill="#2dd4bf" radius={[8, 8, 0, 0]} />
                <Bar dataKey="expense" fill="#fb7185" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="card p-5">
          <h2 className="text-lg font-semibold">Spending mix</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.spendingByCategory} dataKey="amount" nameKey="name" innerRadius={58} outerRadius={84}>
                  {data.spendingByCategory.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {data.spendingByCategory.slice(0, 4).map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />{item.name}</span>
                <span>{money(item.amount, currency)}</span>
              </div>
            ))}
            {data.spendingByCategory.length === 0 ? <p className="muted text-sm">No spending recorded this month yet.</p> : null}
          </div>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <article className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent activity</h2>
            <Link href="/transactions" className="text-sm text-teal-300">View all</Link>
          </div>
          <div className="space-y-3">
            {data.recentTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded-2xl bg-[var(--bg-soft)] px-4 py-3">
                <div>
                  <p className="font-medium">{tx.payee}</p>
                  <p className="muted text-sm">{tx.categoryName ?? tx.type} · {tx.accountName} · {shortDate(tx.date)}</p>
                </div>
                <p className={tx.type === "Income" ? "text-teal-300" : tx.type === "Expense" ? "text-rose-300" : ""}>
                  {tx.type === "Expense" ? "-" : tx.type === "Income" ? "+" : ""}{money(tx.amount, currency)}
                </p>
              </div>
            ))}
            {data.recentTransactions.length === 0 ? <p className="muted">Add a transaction to start the activity feed.</p> : null}
          </div>
        </article>
        <article className="card p-5">
          <h2 className="text-lg font-semibold">Insights</h2>
          <div className="mt-4 space-y-3">
            {data.insights.map((item) => <p key={item} className="rounded-2xl bg-[var(--bg-soft)] p-3 text-sm leading-6">{item}</p>)}
          </div>
          <h3 className="mt-6 font-medium">Upcoming bills</h3>
          <div className="mt-3 space-y-2">
            {data.upcomingBills.map((bill) => (
              <div key={bill.id} className="flex justify-between text-sm">
                <span>{bill.name}</span>
                <span>{money(bill.amount, currency)}</span>
              </div>
            ))}
            {data.upcomingBills.length === 0 ? <p className="muted text-sm">No bills due in the next three weeks.</p> : null}
          </div>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Budgets</h2>
            <Link href="/budgets" className="text-sm text-teal-300">Manage</Link>
          </div>
          <div className="space-y-4">
            {data.budgets.slice(0, 5).map((budget) => {
              const pct = budget.amount <= 0 ? 0 : Math.min(100, (budget.spent / budget.amount) * 100);
              return (
                <div key={budget.id}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span>{budget.categoryName}</span>
                    <span>{money(budget.spent, currency)} / {money(budget.amount, currency)}</span>
                  </div>
                  <div className="progress"><span style={{ width: `${pct}%`, background: pct > 100 ? "#fb7185" : budget.categoryColor }} /></div>
                </div>
              );
            })}
            {data.budgets.length === 0 ? <p className="muted text-sm">Set monthly category limits to track remaining spend.</p> : null}
          </div>
        </article>
        <article className="card p-5">
          <h2 className="text-lg font-semibold">Accounts</h2>
          <div className="mt-4 space-y-3">
            {data.accounts.map((account) => (
              <div key={account.id} className="flex items-center justify-between rounded-2xl bg-[var(--bg-soft)] px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full" style={{ background: account.color }} />
                  <div>
                    <p>{account.name}</p>
                    <p className="muted text-xs">{account.type}</p>
                  </div>
                </div>
                <p>{money(account.balance, currency)}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
