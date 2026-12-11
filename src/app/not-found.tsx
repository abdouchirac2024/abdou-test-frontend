import Link from "next/link";

/** Page 404 de l'application, en français plutôt que celle de Next.js. */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-5xl font-semibold text-slate-300">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Page introuvable</h1>
      <p className="mt-3 text-sm text-slate-500">
        Cette adresse ne correspond à aucune page du site.
      </p>

      <Link
        href="/products"
        className="mt-6 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
      >
        Retour au catalogue
      </Link>
    </main>
  );
}
