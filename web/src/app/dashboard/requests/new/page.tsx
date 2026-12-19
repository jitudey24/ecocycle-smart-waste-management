"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DashboardNavbar from "@/components/DashboardNavbar";
import { authClient } from "@/lib/auth-client";
import { apiRequest } from "@/lib/api";

type Category = { _id: string; name: string; description: string; pricePerKg: number };
type ServiceArea = { _id: string; name: string; city: string };

export default function NewCollectionRequestPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [weight, setWeight] = useState("5");
  const [pickupAddress, setPickupAddress] = useState("");
  const [serviceArea, setServiceArea] = useState("");
  const [preferredPickupAt, setPreferredPickupAt] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) { router.replace("/sign-in"); return; }
    const role = String((session.user as typeof session.user & { role?: string }).role ?? "CUSTOMER").toUpperCase();
    if (role !== "CUSTOMER") { router.replace(role === "ADMIN" ? "/admin/dashboard" : "/operator/dashboard"); return; }
    Promise.all([
      apiRequest<{ data: Category[] }>("/categories"),
      apiRequest<{ data: ServiceArea[] }>("/service-areas")
    ]).then(([categoryResult, areaResult]) => {
      setCategories(categoryResult.data);
      setAreas(areaResult.data);
      if (categoryResult.data[0]) setCategoryId(categoryResult.data[0]._id);
      if (areaResult.data[0]) setServiceArea(areaResult.data[0].name);
    }).catch((e) => setError(e instanceof Error ? e.message : "Could not load form options"))
      .finally(() => setPageLoading(false));
  }, [isPending, session, router]);

  const selectedCategory = useMemo(() => categories.find((item) => item._id === categoryId), [categories, categoryId]);
  const estimate = selectedCategory ? selectedCategory.pricePerKg * Number(weight || 0) : 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!categoryId || !serviceArea || !preferredPickupAt) { setError("Please complete all required fields."); return; }
    if (new Date(preferredPickupAt).getTime() <= Date.now()) { setError("Choose a future pickup date and time."); return; }
    setLoading(true);
    try {
      const result = await apiRequest<{ data: { requestNumber: string } }>("/requests", {
        method: "POST",
        body: JSON.stringify({
          items: [{ categoryId, estimatedWeightKg: Number(weight) }],
          pickupAddress,
          serviceArea,
          preferredPickupAt: new Date(preferredPickupAt).toISOString(),
          description
        })
      });
      setSuccess(`Request ${result.data.requestNumber} submitted successfully.`);
      setTimeout(() => router.push("/dashboard"), 900);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit your request.");
    } finally {
      setLoading(false);
    }
  }

  if (isPending || !session?.user || pageLoading) return <main className="p-10 text-center text-slate-600">Loading request form...</main>;

  return <><DashboardNavbar role="CUSTOMER" /><main className="mx-auto max-w-3xl px-5 py-10">
    <Link href="/dashboard" className="text-sm font-semibold text-green-700">← Back to dashboard</Link>
    <p className="mt-7 text-sm font-bold uppercase tracking-widest text-green-700">Waste collection</p>
    <h1 className="mt-2 text-3xl font-black text-slate-900">Create a collection request</h1>
    <p className="mt-2 text-slate-600">Share what you want collected and choose a convenient pickup time.</p>
    <form onSubmit={handleSubmit} className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{success}</p>}
      <div><label htmlFor="category" className="mb-2 block text-sm font-bold">Waste category</label><select id="category" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3">{categories.length === 0 && <option value="">No categories available</option>}{categories.map((item) => <option key={item._id} value={item._id}>{item.name} · ৳{item.pricePerKg}/kg</option>)}</select>{selectedCategory && <p className="mt-2 text-xs text-slate-500">{selectedCategory.description}</p>}</div>
      <div><label htmlFor="weight" className="mb-2 block text-sm font-bold">Estimated weight (kg)</label><input id="weight" type="number" min="0.1" step="0.1" required value={weight} onChange={(e) => setWeight(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" /></div>
      <div><label htmlFor="area" className="mb-2 block text-sm font-bold">Service area</label><select id="area" required value={serviceArea} onChange={(e) => setServiceArea(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3">{areas.length === 0 && <option value="">No active service areas available</option>}{areas.map((area) => <option key={area._id} value={area.name}>{area.name}, {area.city}</option>)}</select></div>
      <div><label htmlFor="address" className="mb-2 block text-sm font-bold">Full pickup address</label><textarea id="address" required minLength={8} value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} rows={3} placeholder="House, road, area and nearby landmark" className="w-full rounded-xl border border-slate-300 px-4 py-3" /></div>
      <div><label htmlFor="pickup" className="mb-2 block text-sm font-bold">Preferred pickup date and time</label><input id="pickup" type="datetime-local" required min={new Date(Date.now() + 60_000).toISOString().slice(0, 16)} value={preferredPickupAt} onChange={(e) => setPreferredPickupAt(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" /></div>
      <div><label htmlFor="description" className="mb-2 block text-sm font-bold">Additional details (optional)</label><textarea id="description" maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Any instructions for the collection team" className="w-full rounded-xl border border-slate-300 px-4 py-3" /></div>
      <div className="rounded-xl bg-green-50 p-4"><p className="text-sm text-green-800">Estimated collection fee</p><p className="mt-1 text-2xl font-black text-green-900">৳{Number.isFinite(estimate) ? estimate.toFixed(2) : "0.00"}</p><p className="mt-1 text-xs text-green-800">Final fee may change after the operator records the actual weight.</p></div>
      <button disabled={loading || categories.length === 0 || areas.length === 0} type="submit" className="w-full rounded-xl bg-green-700 px-5 py-3 font-bold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Submitting..." : "Submit collection request"}</button>
    </form>
  </main></>;
}
