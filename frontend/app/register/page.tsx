"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { authApi, saveSession } from "@/lib/api";

const currencies = ["USD", "EUR", "GBP", "LKR", "INR", "AUD", "CAD", "JPY"];

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const auth = await authApi.register({ fullName, email, password, currency });
      saveSession(auth);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create the account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <form onSubmit={onSubmit} className="card w-full max-w-lg p-7 fade-up">
        <p className="chip w-fit">Start in under a minute</p>
        <h1 className="mt-4 text-3xl font-semibold">Create your Spendumi account</h1>
        <p className="muted mt-2">We will set up starter accounts and a full category system for you.</p>
        <label className="mt-6 block text-sm">Full name</label>
        <input className="field mt-2" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        <label className="mt-4 block text-sm">Email</label>
        <input className="field mt-2" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm">Password</label>
            <input className="field mt-2" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm">Currency</label>
            <select className="field mt-2" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {currencies.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
        </div>
        {error ? <p className="mt-4 text-sm text-rose-400">{error}</p> : null}
        <button className="btn btn-primary mt-6 w-full" disabled={loading}>
          {loading ? "Creating account…" : "Create account"} <ArrowRight size={16} />
        </button>
        <p className="muted mt-5 text-sm">
          Already have an account? <Link href="/login" className="text-teal-300">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
