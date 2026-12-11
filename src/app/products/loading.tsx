import { Spinner } from "@/components/Spinner";

/**
 * Affiché pendant que le serveur interroge l'API. Next.js l'utilise comme
 * repli Suspense de la route, sans code supplémentaire.
 */
export default function Loading() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Produits</h1>
      <Spinner label="Chargement du catalogue…" />
    </main>
  );
}
