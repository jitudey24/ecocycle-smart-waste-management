"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Props = { role: "CUSTOMER" | "OPERATOR" | "ADMIN" };

export default function DashboardNavbar({ role }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const dashboard = role === "ADMIN" ? "/admin/dashboard" : role === "OPERATOR" ? "/operator/dashboard" : "/dashboard";
  const profile = role === "ADMIN" ? "/admin/profile" : role === "OPERATOR" ? "/operator/profile" : "/dashboard/profile";

  async function logout() {
    await authClient.signOut();
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <Link href="/" className="text-xl font-black text-green-800">♻ EcoCycle</Link>
        <nav className="flex items-center gap-5">
          <Link href={dashboard} className="text-sm font-semibold text-slate-700 hover:text-green-700">Dashboard</Link>
          {role === "CUSTOMER" && <Link href="/categories" className="hidden text-sm font-semibold text-slate-700 sm:block">Waste categories</Link>}
          <div className="relative">
            <button type="button" onClick={() => setOpen(value => !value)} className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-left hover:bg-slate-50" aria-expanded={open}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 text-sm font-black text-green-800">{session?.user?.name?.slice(0,1).toUpperCase() ?? "U"}</span>
              <span className="hidden max-w-36 sm:block"><span className="block truncate text-sm font-bold">{session?.user?.name ?? "My account"}</span><span className="block text-xs text-slate-500">{role.toLowerCase()}</span></span>
              <span className="text-xs">▾</span>
            </button>
            {open && <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="border-b border-slate-100 px-3 py-2"><p className="truncate text-sm font-bold">{session?.user?.name}</p><p className="truncate text-xs text-slate-500">{session?.user?.email}</p></div>
              <Link onClick={() => setOpen(false)} href={profile} className="mt-1 block rounded-xl px-3 py-2 text-sm hover:bg-green-50">My profile</Link>
              <button onClick={logout} className="block w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50">Sign out</button>
            </div>}
          </div>
        </nav>
      </div>
    </header>
  );
}
