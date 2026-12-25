"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, getStoredUser, saveUser } from "@/lib/api";
import type { Category, User } from "@/lib/types";
import { useRefresh } from "@/lib/useRefresh";

const currencies = ["USD", "EUR", "GBP", "LKR", "INR", "AUD", "CAD", "JPY"];

export default function SettingsPage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"Expense" | "Income">("Expense");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) {
      setEmail(stored.email);
      setFullName(stored.fullName);
      setCurrency(stored.currency);
    }
  }, []);

  const load = useCallback(() => {
    api<Category[]>("/api/categories").then(setCategories).catch((err) => setError(err.message));
  }, []);
  useRefresh(load);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    try {
      const user = await api<User>("/api/profile", { method: "PUT", body: JSON.stringify({ fullName, currency }) });
      saveUser(user);
      setMessage("Profile updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the profile.");
    }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    await api("/api/categories", {
      method: "POST",
      body: JSON.stringify({ name, kind, groupName: kind === "Income" ? "Income" : "Custom", color: "#38BDF8", icon: "circle" }),
    });
    setName("");
    load();
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2 fade-up">
      <form onSubmit={saveProfile} className="card p-5">
        <h2 className="text-lg font-semibold">Profile</h2>
        <p className="muted mt-1 text-sm">{email}</p>
        <label className="mt-4 block text-sm">Full name</label>
        <input className="field mt-2" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <label className="mt-4 block text-sm">Currency</label>
        <select className="field mt-2" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {currencies.map((item) => <option key={item}>{item}</option>)}
        </select>
        {message ? <p className="mt-3 text-sm text-teal-300">{message}</p> : null}
        {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
        <button className="btn btn-primary mt-4">Save profile</button>
      </form>
      <section className="card p-5">
        <h2 className="text-lg font-semibold">Categories</h2>
        <form onSubmit={addCategory} className="mt-4 grid gap-3 md:grid-cols-[1fr_140px_auto]">
          <input className="field" placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} required />
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value as "Expense" | "Income")}>
            <option>Expense</option>
            <option>Income</option>
          </select>
          <button className="btn btn-primary">Add</button>
        </form>
        <div className="mt-5 max-h-[480px] space-y-2 overflow-auto">
          {categories.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-2xl bg-[var(--bg-soft)] px-4 py-3 text-sm">
              <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />{item.name}</span>
              <span className="muted">{item.kind} · {item.groupName}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
