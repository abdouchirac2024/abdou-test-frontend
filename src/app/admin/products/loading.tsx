import { Spinner } from "@/components/Spinner";

export default function Loading() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Administration des produits</h1>
      <Spinner label="Chargement du catalogue…" />
    </main>
  );
}
