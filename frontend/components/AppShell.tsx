"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight, ChartPie, CreditCard, Goal, LayoutDashboard, LogOut, Menu, Moon, Plus, Receipt, Repeat, Settings, Sun, Wallet, X,
} from "lucide-react";
import { api, authApi, getAccessToken, getStoredUser, saveUser } from "@/lib/api";
import type { Account, Category, User } from "@/lib/types";
import { cn } from "@/lib/cn";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/accounts", label: "Accounts", icon: Wallet },
  { href: "/budgets", label: "Budgets", icon: ChartPie },
  { href: "/goals", label: "Goals", icon: Goal },
  { href: "/recurring", label: "Bills", icon: Repeat },
  { href: "/reports", label: "Reports", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [light, setLight] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setUser(getStoredUser());
    setLight(document.documentElement.classList.contains("light"));
    authApi.me().then((me) => {
      saveUser(me);
      setUser(me);
      setReady(true);
    }).catch(() => {
      router.replace("/login");
    });
  }, [router]);

  function toggleTheme() {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    localStorage.setItem("spendumi.theme", next ? "light" : "dark");
  }

  async function logout() {
    await authApi.logout();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      {!ready ? <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--bg)] muted">Loading your workspace…</div> : null}
      <aside className="hidden border-r border-[var(--line)] p-5 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-8 flex items-center gap-3 text-lg font-semibold">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-400 text-teal-950">S</span>
          Spendumi
        </Link>
        <nav className="space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={cn("nav-link", pathname === item.href && "active")}>
                <Icon size={18} /> {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto card p-4">
          <p className="text-sm font-medium">{user?.fullName}</p>
          <p className="muted text-xs">{user?.email}</p>
          <button className="btn btn-ghost mt-4 w-full" onClick={logout}><LogOut size={16} /> Sign out</button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] px-4 py-3 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button className="btn btn-ghost md:hidden" onClick={() => setMenuOpen(true)}><Menu size={18} /></button>
            <div>
              <p className="text-sm muted">Personal finance</p>
              <h1 className="text-lg font-semibold">{nav.find((item) => item.href === pathname)?.label ?? "Overview"}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost" onClick={toggleTheme}>{light ? <Moon size={16} /> : <Sun size={16} />}</button>
            <button className="btn btn-primary" onClick={() => setComposerOpen(true)}><Plus size={16} /> Add</button>
          </div>
        </header>
        <main className="flex-1 px-4 py-5 pb-28 md:px-8 md:pb-8">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--bg-elev)_92%,transparent)] px-2 py-2 backdrop-blur-xl md:hidden">
        {nav.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={cn("flex flex-col items-center gap-1 rounded-xl py-2 text-[11px]", pathname === item.href ? "text-teal-300" : "muted")}>
              <Icon size={18} /> {item.label}
            </Link>
          );
        })}
        <button className="flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] muted" onClick={() => setMenuOpen(true)}>
          <Menu size={18} /> More
        </button>
      </nav>

      {menuOpen ? (
        <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setMenuOpen(false)}>
          <div className="absolute inset-y-0 left-0 w-72 bg-[var(--bg-elev)] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between">
              <strong>Spendumi</strong>
              <button onClick={() => setMenuOpen(false)}><X size={18} /></button>
            </div>
            <div className="space-y-1">
              {nav.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} className={cn("nav-link", pathname === item.href && "active")} onClick={() => setMenuOpen(false)}>
                    <Icon size={18} /> {item.label}
                  </Link>
                );
              })}
            </div>
            <button className="btn btn-ghost mt-6 w-full" onClick={logout}><LogOut size={16} /> Sign out</button>
          </div>
        </div>
      ) : null}

      {composerOpen ? <TransactionComposer onClose={() => setComposerOpen(false)} /> : null}
    </div>
  );
}

function TransactionComposer({ onClose }: { onClose: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [type, setType] = useState<"Expense" | "Income" | "Transfer">("Expense");
  const [accountId, setAccountId] = useState("");
  const [transferAccountId, setTransferAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [payee, setPayee] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const now = new Date();
    setDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
    Promise.all([api<Account[]>("/api/accounts"), api<Category[]>("/api/categories")]).then(([acc, cats]) => {
      setAccounts(acc);
      setCategories(cats);
      const primary = acc.find((item) => item.type === "Checking") ?? acc[0];
      setAccountId(primary?.id ?? "");
      setTransferAccountId(acc.find((item) => item.id !== primary?.id)?.id ?? primary?.id ?? "");
    });
  }, []);

  const filteredCategories = useMemo(
    () => categories.filter((item) => item.kind === (type === "Income" ? "Income" : "Expense")),
    [categories, type],
  );

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api("/api/transactions", {
        method: "POST",
        body: JSON.stringify({
          accountId,
          transferAccountId: type === "Transfer" ? transferAccountId : null,
          categoryId: type === "Transfer" ? null : categoryId || null,
          type,
          amount: Number(amount),
          payee: payee || (type === "Transfer" ? "Transfer" : "Untitled"),
          notes,
          date,
          cleared: true,
        }),
      });
      window.dispatchEvent(new Event("spendumi:refresh"));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the transaction.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 grid place-items-end bg-black/50 p-0 sm:place-items-center sm:p-6">
      <div className="card w-full max-w-lg rounded-b-none p-5 sm:rounded-[24px]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Add transaction</h2>
          <button onClick={onClose}><X size={18} /></button>
        </div>
        <div className="mb-4 grid grid-cols-3 gap-2">
          {(["Expense", "Income", "Transfer"] as const).map((item) => (
            <button key={item} className={cn("btn", type === item ? "btn-primary" : "btn-ghost")} onClick={() => setType(item)}>{item}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="field" placeholder="Amount" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <input className="field sm:col-span-2" placeholder="Payee or description" value={payee} onChange={(e) => setPayee(e.target.value)} />
          <select className="field" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {type === "Transfer" ? (
            <select className="field" value={transferAccountId} onChange={(e) => setTransferAccountId(e.target.value)}>
              {accounts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          ) : (
            <select className="field" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Uncategorized</option>
              {filteredCategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          )}
          <textarea className="field sm:col-span-2" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        {error ? <p className="mt-3 text-sm text-rose-400">{error}</p> : null}
        <button className="btn btn-primary mt-4 w-full" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save transaction"}</button>
      </div>
    </div>
  );
}
