import { Spinner } from "@/components/Spinner";

export default function Loading() {
  return (
    <div className="flex-1 p-6">
      <Spinner label="Chargement des commandes…" />
    </div>
  );
}
