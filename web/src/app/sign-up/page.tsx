"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function SignUpPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.message ?? "Unable to create account");
        return;
      }
      window.location.assign("/dashboard");
    } catch {
      setError("Could not connect to the authentication server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <Link href="/" className="font-bold text-green-700">← EcoCycle</Link>
        <h1 className="mt-8 text-3xl font-black">Create your account</h1>
        <p className="mt-2 text-slate-500">Join EcoCycle and book your first collection.</p>
        <label className="mt-7 block text-sm font-bold">Full name
          <input required value={name} onChange={event => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-green-700" />
        </label>
        <label className="mt-5 block text-sm font-bold">Email
          <input required type="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-green-700" />
        </label>
        <label className="mt-5 block text-sm font-bold">Password
          <input required minLength={8} type="password" value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-green-700" />
        </label>
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        <button disabled={loading} className="mt-7 w-full rounded-xl bg-green-700 px-5 py-3 font-bold text-white disabled:opacity-60">
          {loading ? "Creating account..." : "Create account"}
        </button>
        <p className="mt-5 text-center text-sm text-slate-600">Already registered? <Link href="/sign-in" className="font-bold text-green-700">Sign in</Link></p>
      </form>
    </main>
  );
}
