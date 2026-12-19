"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace("/sign-in");
    }
  }, [isPending, session, router]);

  if (isPending || !session?.user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-slate-600">Loading your EcoCycle account...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-12">
      <Link href="/" className="font-bold text-green-700">← EcoCycle home</Link>
      <section className="mt-12 rounded-3xl border border-green-100 bg-white p-8 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-widest text-green-700">Customer dashboard</p>
        <h1 className="mt-3 text-3xl font-black">Welcome, {session.user.name}!</h1>
        <p className="mt-3 text-slate-600">Your EcoCycle account has been created successfully.</p>
        <div className="mt-8 rounded-2xl bg-green-50 p-5">
          <p className="text-sm text-slate-500">Registered email</p>
          <p className="mt-1 font-semibold text-slate-900">{session.user.email}</p>
        </div>
        <button
          onClick={async () => {
            await authClient.signOut();
            router.replace("/sign-in");
          }}
          className="mt-8 rounded-xl border border-slate-300 px-5 py-3 font-bold"
        >
          Sign out
        </button>
      </section>
    </main>
  );
}
