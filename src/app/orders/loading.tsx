import { Spinner } from "@/components/Spinner";

export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Mes commandes</h1>
      <Spinner label="Chargement de vos commandes…" />
    </main>
  );
}
