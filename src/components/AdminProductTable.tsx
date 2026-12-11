"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { ProductForm } from "@/components/ProductForm";
import { ApiError, SessionExpiredError, api } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

/**
 * Îlot interactif de la page d'administration. La liste est fournie par le
 * serveur ; après chaque modification, router.refresh() la fait relire au
 * serveur plutôt que de la recalculer ici — ce qui serait une supposition.
 */
export function AdminProductTable({ products }: { products: Product[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function sessionExpired() {
    router.push("/login?from=/admin/products");
  }

  function done() {
    setCreating(false);
    setEditingId(null);
    setError(null);
    router.refresh();
  }

  async function remove(product: Product) {
    // La suppression est irréversible : on demande confirmation, en
    // rappelant le nom pour éviter la mauvaise ligne.
    if (!window.confirm(`Supprimer « ${product.name} » ?`)) return;

    setDeletingId(product.id);
    setError(null);

    try {
      await api.deleteProduct(product.id);
      router.refresh();
    } catch (cause) {
      if (cause instanceof SessionExpiredError) {
        sessionExpired();
        return;
      }
      // Cas courant : 409 PRODUCT_IN_USE, le produit figure dans une commande.
      setError(
        cause instanceof ApiError
          ? cause.fullMessage
          : cause instanceof Error
            ? cause.message
            : "Suppression impossible",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="mb-6 rounded-lg border border-slate-200 bg-white p-5">
        {creating ? (
          <>
            <h2 className="mb-4 font-medium">Nouveau produit</h2>
            <ProductForm
              onDone={done}
              onCancel={() => setCreating(false)}
              onSessionExpired={sessionExpired}
            />
          </>
        ) : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Ajouter un produit
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      {/* overflow-x-auto et non overflow-hidden : sur un écran étroit, le
          tableau doit pouvoir défiler horizontalement plutôt que voir ses
          colonnes de droite rognées. min-w empêche l'écrasement illisible. */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[34rem] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Produit</th>
              <th className="px-4 py-3 text-right font-medium">Prix</th>
              <th className="px-4 py-3 text-right font-medium">Stock</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {products.map((product) => (
              // Un fragment par produit : la ligne et, au besoin, la ligne
              // d'édition dépliée juste en dessous.
              <tr key={product.id} className="align-top">
                {editingId === product.id ? (
                  <td colSpan={4} className="px-4 py-4">
                    <h3 className="mb-4 font-medium">Modifier « {product.name} »</h3>
                    <ProductForm
                      product={product}
                      onDone={done}
                      onCancel={() => setEditingId(null)}
                      onSessionExpired={sessionExpired}
                    />
                  </td>
                ) : (
                  <>
                    <td className="px-4 py-3">
                      <p className="font-medium">{product.name}</p>
                      {product.description && (
                        <p className="mt-0.5 line-clamp-1 hidden text-xs text-slate-500 sm:block">
                          {product.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">{formatPrice(product.price)}</td>
                    <td className="px-4 py-3 text-right">
                      {product.stock === 0 ? (
                        <span className="font-medium text-red-600">0</span>
                      ) : (
                        product.stock
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(product.id)}
                          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs transition hover:bg-slate-50"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(product)}
                          disabled={deletingId === product.id}
                          className="rounded-md border border-red-200 px-2.5 py-1 text-xs text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                        >
                          {deletingId === product.id ? "…" : "Supprimer"}
                        </button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {products.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            Aucun produit dans le catalogue.
          </p>
        )}
      </div>
    </>
  );
}
