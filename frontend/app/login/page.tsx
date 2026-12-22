"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { authApi, saveSession } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const auth = await authApi.login({ email, password });
      saveSession(auth);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="hidden flex-col justify-between p-10 lg:flex">
        <div className="flex items-center gap-3 text-lg font-semibold">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-400 text-teal-950">S</span>
          Spendumi
        </div>
        <div className="max-w-xl fade-up">
          <p className="chip mb-5 w-fit"><Sparkles size={14} /> Built for 2026 money workflows</p>
          <h1 className="text-5xl font-semibold tracking-tight">See cash flow, budgets, and net worth in one calm workspace.</h1>
          <p className="muted mt-5 text-lg">Spendumi combines the clarity of modern dashboards with hands-on budgeting, bill tracking, and savings goals.</p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              ["Safe to spend", "Know what is actually free after bills."],
              ["Live budgets", "Watch category limits as you spend."],
              ["Net worth", "Assets and debts stay in one picture."],
            ].map(([title, copy]) => (
              <div key={title} className="card p-4">
                <p className="font-medium">{title}</p>
                <p className="muted mt-2 text-sm">{copy}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="muted flex items-center gap-2 text-sm"><ShieldCheck size={16} /> Local SQL Server storage with encrypted passwords.</p>
      </section>
      <section className="grid place-items-center p-6">
        <form onSubmit={onSubmit} className="card w-full max-w-md p-7 fade-up">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-400 text-teal-950"><Wallet size={18} /></span>
            <strong>Spendumi</strong>
          </div>
          <h2 className="text-3xl font-semibold">Welcome back</h2>
          <p className="muted mt-2">Sign in to continue tracking your money.</p>
          <label className="mt-6 block text-sm">Email</label>
          <input className="field mt-2" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label className="mt-4 block text-sm">Password</label>
          <input className="field mt-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error ? <p className="mt-4 text-sm text-rose-400">{error}</p> : null}
          <button className="btn btn-primary mt-6 w-full" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"} <ArrowRight size={16} />
          </button>
          <p className="muted mt-5 text-sm">
            New here? <Link href="/register" className="text-teal-300">Create an account</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
