"use client";

import { useCallback, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "@/lib/api";
import { useCurrency } from "@/lib/useCurrency";
import { money } from "@/lib/format";
import type { Reports } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

export default function ReportsPage() {
  const currency = useCurrency();
  const [data, setData] = useState<Reports | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<Reports>("/api/reports").then(setData).catch((err) => setError(err.message));
  }, []);
  useRefresh(load);

  if (error) return <p className="text-rose-400">{error}</p>;
  if (!data) return <p className="muted">Building reports…</p>;

  return (
    <div className="space-y-5 fade-up">
      <section className="grid gap-4 md:grid-cols-4">
        <article className="card p-5"><p className="muted text-sm">Income</p><p className="mt-2 text-2xl font-semibold">{money(data.income, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Spending</p><p className="mt-2 text-2xl font-semibold">{money(data.expense, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Net</p><p className="mt-2 text-2xl font-semibold">{money(data.net, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Savings rate</p><p className="mt-2 text-2xl font-semibold">{data.savingsRate}%</p></article>
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        <article className="card p-5">
          <h2 className="text-lg font-semibold">Monthly cash flow</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyCashFlow}>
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
          <h2 className="text-lg font-semibold">Net worth trend</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.netWorthTrend}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="label" stroke="#93a4bb" />
                <YAxis stroke="#93a4bb" />
                <Tooltip />
                <Area type="monotone" dataKey="netWorth" stroke="#38bdf8" fill="rgba(56,189,248,0.2)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>
      <section className="grid gap-4 xl:grid-cols-2">
        <article className="card p-5">
          <h2 className="text-lg font-semibold">Spending by category</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.spendingByCategory} dataKey="amount" nameKey="name" outerRadius={90}>
                  {data.spendingByCategory.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="card p-5">
          <h2 className="text-lg font-semibold">Income sources</h2>
          <div className="mt-4 space-y-3">
            {data.incomeByCategory.map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-2xl bg-[var(--bg-soft)] px-4 py-3">
                <span>{item.name}</span>
                <span>{money(item.amount, currency)}</span>
              </div>
            ))}
            {data.incomeByCategory.length === 0 ? <p className="muted">No income in this period.</p> : null}
          </div>
        </article>
      </section>
    </div>
  );
}
