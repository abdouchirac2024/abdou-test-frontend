"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { ApiError, SessionExpiredError } from "@/lib/api";
import { api } from "@/lib/api";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  const { lines, totalItems, totalPrice, setQuantity, remove, clear } = useCart();
  const { user, loading } = useAuth();
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function validate() {
    setError(null);
    setSubmitting(true);

    try {
      await api.createOrder(
        lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
      );
      // La commande est passée : le panier n'a plus de raison d'être.
      clear();
      router.push("/orders");
      router.refresh();
    } catch (cause) {
      if (cause instanceof SessionExpiredError) {
        // Le panier est conservé : après reconnexion, l'utilisateur
        // retrouve sa sélection et peut valider.
        router.push("/login?from=/cart");
        return;
      }
      setError(
        cause instanceof ApiError
          ? cause.fullMessage
          : cause instanceof Error
            ? cause.message
            : "La commande a échoué",
      );
      setSubmitting(false);
    }
  }

  if (lines.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-semibold">Panier</h1>
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
          <p className="text-sm text-slate-500">Votre panier est vide.</p>
          <Link
            href="/products"
            className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Voir le catalogue
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-1 text-2xl font-semibold">Panier</h1>
      <p className="mb-6 text-sm text-slate-500">
        {totalItems} article{totalItems > 1 ? "s" : ""}
      </p>

      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {lines.map((line) => (
          <li key={line.productId} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{line.name}</p>
              <p className="text-sm text-slate-500">{formatPrice(line.price)} l&apos;unité</p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor={`qty-${line.productId}`} className="sr-only">
                Quantité pour {line.name}
              </label>
              <input
                id={`qty-${line.productId}`}
                type="number"
                min={1}
                // Borné par le stock connu ; le backend revérifie de toute façon.
                max={line.stock}
                value={line.quantity}
                onChange={(e) => setQuantity(line.productId, Number(e.target.value))}
                className="w-20 rounded-md border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-slate-900"
              />
              <span className="w-24 text-right text-sm font-medium">
                {formatPrice(line.price * line.quantity)}
              </span>
              <button
                type="button"
                onClick={() => remove(line.productId)}
                className="text-sm text-slate-400 transition hover:text-red-600"
                aria-label={`Retirer ${line.name}`}
              >
                Retirer
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4">
        <span className="text-sm text-slate-500">Total</span>
        <span className="text-xl font-semibold">{formatPrice(totalPrice)}</span>
      </div>

      <div className="mt-4 space-y-3">
        <ErrorMessage message={error} />

        {/* Tant que la session est en cours de lecture, on n'affiche pas
            « connectez-vous » : ce serait faux une fois sur deux. */}
        {loading ? null : user ? (
          <button
            type="button"
            onClick={validate}
            disabled={submitting}
            className="w-full rounded-md bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Validation…" : "Valider la commande"}
          </button>
        ) : (
          <Link
            href="/login?from=/cart"
            className="block w-full rounded-md bg-slate-900 px-4 py-3 text-center text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Se connecter pour commander
          </Link>
        )}

        <button
          type="button"
          onClick={clear}
          className="w-full rounded-md border border-slate-300 px-4 py-2 text-sm transition hover:bg-slate-50"
        >
          Vider le panier
        </button>
      </div>
    </main>
  );
}
