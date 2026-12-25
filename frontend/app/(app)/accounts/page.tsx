"use client";

import { FormEvent, useCallback, useState } from "react";
import { api } from "@/lib/api";
import { useCurrency } from "@/lib/useCurrency";
import { money } from "@/lib/format";
import type { Account } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

const types = ["Checking", "Savings", "Credit", "Cash", "Investment", "Loan"];

export default function AccountsPage() {
  const currency = useCurrency();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("Checking");
  const [balance, setBalance] = useState("0");
  const [institution, setInstitution] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<Account[]>("/api/accounts").then(setAccounts).catch((err) => setError(err.message));
  }, []);
  useRefresh(load);

  async function create(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/accounts", {
        method: "POST",
        body: JSON.stringify({ name, type, balance: Number(balance), institution, color: "#14B8A6", includeInNetWorth: true }),
      });
      setName("");
      setBalance("0");
      setInstitution("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account.");
    }
  }

  async function remove(id: string) {
    try {
      await api(`/api/accounts/${id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the account.");
    }
  }

  const assets = accounts.filter((x) => !x.isLiability).reduce((sum, x) => sum + x.balance, 0);
  const debts = accounts.filter((x) => x.isLiability).reduce((sum, x) => sum + x.balance, 0);

  return (
    <div className="space-y-5 fade-up">
      <section className="grid gap-4 md:grid-cols-3">
        <article className="card p-5"><p className="muted text-sm">Assets</p><p className="mt-2 text-2xl font-semibold">{money(assets, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Liabilities</p><p className="mt-2 text-2xl font-semibold">{money(debts, currency)}</p></article>
        <article className="card p-5"><p className="muted text-sm">Net worth</p><p className="mt-2 text-2xl font-semibold">{money(assets - debts, currency)}</p></article>
      </section>
      <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={create} className="card p-5">
          <h2 className="text-lg font-semibold">Add account</h2>
          <input className="field mt-4" placeholder="Account name" value={name} onChange={(e) => setName(e.target.value)} required />
          <select className="field mt-3" value={type} onChange={(e) => setType(e.target.value)}>{types.map((item) => <option key={item}>{item}</option>)}</select>
          <input className="field mt-3" placeholder="Institution" value={institution} onChange={(e) => setInstitution(e.target.value)} />
          <input className="field mt-3" type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} />
          {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
          <button className="btn btn-primary mt-4 w-full">Save account</button>
        </form>
        <div className="grid gap-4 md:grid-cols-2">
          {accounts.map((account) => (
            <article key={account.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="chip">{account.type}</p>
                  <h3 className="mt-3 text-xl font-semibold">{account.name}</h3>
                  <p className="muted text-sm">{account.institution || "Manual account"}</p>
                </div>
                <span className="h-3 w-3 rounded-full" style={{ background: account.color }} />
              </div>
              <p className="mt-6 text-3xl font-semibold">{money(account.balance, currency)}</p>
              <button className="mt-4 text-sm text-rose-300" onClick={() => remove(account.id)}>Delete</button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
