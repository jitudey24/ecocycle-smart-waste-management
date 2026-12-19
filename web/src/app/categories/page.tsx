import Link from "next/link";

type Category = {
  _id: string;
  name: string;
  description: string;
  pricePerKg: number;
  imageUrl?: string;
};

type CategoriesResult =
  | { status: "success"; categories: Category[] }
  | { status: "error"; message: string };

async function getCategories(): Promise<CategoriesResult> {
  const baseUrl = process.env.API_INTERNAL_URL ?? "http://localhost:5000";

  try {
    const response = await fetch(`${baseUrl}/api/v1/categories`, {
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || result.success !== true) {
      return {
        status: "error",
        message: result.message ?? `Category API request failed (${response.status}).`,
      };
    }

    return {
      status: "success",
      categories: Array.isArray(result.data) ? result.data : [],
    };
  } catch {
    return {
      status: "error",
      message: "Could not connect to the EcoCycle API. Make sure the API server is running on port 5000.",
    };
  }
}

export default async function CategoriesPage() {
  const result = await getCategories();

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-12">
      <Link href="/" className="font-bold text-green-700">
        ← EcoCycle
      </Link>

      <p className="mt-16 text-sm font-black uppercase tracking-widest text-green-700">
        Waste categories
      </p>
      <h1 className="mt-3 text-5xl font-black">Know what you recycle.</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
        Available materials and collection rates are managed by the EcoCycle team.
      </p>

      {result.status === "error" ? (
        <p className="mt-10 rounded-2xl border border-red-200 bg-red-50 p-8 text-red-700">
          {result.message}
        </p>
      ) : result.categories.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
          No active waste categories are available yet.
        </p>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {result.categories.map((category) => (
            <article
              key={category._id}
              className="rounded-3xl border border-slate-200 bg-white p-7"
            >
              <h2 className="text-xl font-extrabold">{category.name}</h2>
              <p className="mt-3 leading-7 text-slate-600">
                {category.description}
              </p>
              <p className="mt-6 font-bold text-green-700">
                ৳{category.pricePerKg} / kg
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
