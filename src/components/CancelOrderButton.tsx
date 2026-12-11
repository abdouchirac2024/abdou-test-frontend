"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, SessionExpiredError, api } from "@/lib/api";

/**
 * Seule partie interactive de la liste des commandes, qui reste rendue
 * côté serveur. Après annulation, router.refresh() fait relire la liste
 * au serveur : le statut affiché est celui que l'API vient de confirmer,
 * pas une supposition du navigateur.
 */
export function CancelOrderButton({ orderId }: { orderId: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setPending(true);
    setError(null);

    try {
      await api.cancelOrder(orderId);
      router.refresh();
    } catch (cause) {
      if (cause instanceof SessionExpiredError) {
        router.push("/login?from=/orders");
        return;
      }
      setError(
        cause instanceof ApiError
          ? cause.fullMessage
          : cause instanceof Error
            ? cause.message
            : "L'annulation a échoué",
      );
      setPending(false);
    }
  }

  return (
    <div className="mt-4 space-y-2">
      <button
        type="button"
        onClick={cancel}
        disabled={pending}
        className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Annulation…" : "Annuler la commande"}
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
