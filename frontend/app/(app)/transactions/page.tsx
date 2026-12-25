"use client";

import { useCallback, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useCurrency } from "@/lib/useCurrency";
import { fullDate, money } from "@/lib/format";
import type { Account, Category, Transaction } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

export default function TransactionsPage() {
  const currency = useCurrency();
  const [items, setItems] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [accountId, setAccountId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (type) params.set("type", type);
    if (accountId) params.set("accountId", accountId);
    Promise.all([
      api<Transaction[]>(`/api/transactions?${params.toString()}`),
      api<Account[]>("/api/accounts"),
      api<Category[]>("/api/categories"),
    ]).then(([tx, acc, cats]) => {
      setItems(tx);
      setAccounts(acc);
      setCategories(cats);
    }).catch((err) => setError(err.message));
  }, [search, type, accountId]);
  useRefresh(load);

  const totals = useMemo(() => ({
    income: items.filter((x) => x.type === "Income").reduce((sum, x) => sum + x.amount, 0),
    expense: items.filter((x) => x.type === "Expense").reduce((sum, x) => sum + x.amount, 0),
  }), [items]);

  async function remove(id: string) {
    await api(`/api/transactions/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-5 fade-up">
      <section className="grid gap-4 md:grid-cols-3">
        <article className="card p-5"><p className="muted text-sm">Shown income</p><p className="mt-2 text-2xl font-semibold">{money(totals.income, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Shown spending</p><p className="mt-2 text-2xl font-semibold">{money(totals.expense, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Entries</p><p className="mt-2 text-2xl font-semibold">{items.length}</p></article>
      </section>
      <section className="card p-5">
        <div className="grid gap-3 md:grid-cols-4">
          <input className="field" placeholder="Search payee or notes" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="field" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            <option>Income</option>
            <option>Expense</option>
            <option>Transfer</option>
          </select>
          <select className="field" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            <option value="">All accounts</option>
            {accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <button className="btn btn-ghost" onClick={load}>Apply filters</button>
        </div>
        {error ? <p className="mt-3 text-rose-400">{error}</p> : null}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="muted">
              <tr>
                <th className="pb-3">Date</th>
                <th className="pb-3">Payee</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Account</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((tx) => (
                <tr key={tx.id} className="border-t border-[var(--line)]">
                  <td className="py-3">{fullDate(tx.date)}</td>
                  <td>{tx.payee}</td>
                  <td>{tx.categoryName ?? tx.type}</td>
                  <td>{tx.type === "Transfer" ? `${tx.accountName} → ${tx.transferAccountName}` : tx.accountName}</td>
                  <td className={tx.type === "Income" ? "text-teal-300" : tx.type === "Expense" ? "text-rose-300" : ""}>
                    {tx.type === "Expense" ? "-" : tx.type === "Income" ? "+" : ""}{money(tx.amount, currency)}
                  </td>
                  <td><button className="text-rose-300" onClick={() => remove(tx.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 ? <p className="muted mt-4">No transactions match these filters.</p> : null}
        </div>
        <p className="muted mt-4 text-xs">{categories.length} categories available for new entries.</p>
      </section>
    </div>
  );
}
