"use client";

import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { ApiError, SessionExpiredError, api, type ProductPayload } from "@/lib/api";
import type { Product } from "@/lib/types";

interface ProductFormProps {
  /** Produit à modifier ; absent, le formulaire crée. */
  product?: Product;
  onDone: () => void;
  onCancel?: () => void;
  onSessionExpired: () => void;
}

/**
 * Formulaire unique pour la création et la modification : l'API attend le
 * même corps dans les deux cas, seule la méthode change. En écrire deux
 * ferait dériver l'un des deux à la première correction.
 */
export function ProductForm({ product, onDone, onCancel, onSessionExpired }: ProductFormProps) {
  const isEdit = product !== undefined;

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [stock, setStock] = useState(product ? String(product.stock) : "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload: ProductPayload = {
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      stock: Number(stock),
    };

    try {
      if (isEdit) {
        await api.updateProduct(product.id, payload);
      } else {
        await api.createProduct(payload);
      }
      onDone();
    } catch (cause) {
      if (cause instanceof SessionExpiredError) {
        onSessionExpired();
        return;
      }
      // ApiError porte les champs refusés par la validation du backend.
      setError(
        cause instanceof ApiError
          ? cause.fullMessage
          : cause instanceof Error
            ? cause.message
            : "Enregistrement impossible",
      );
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900";

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`name-${product?.id ?? "new"}`} className="mb-1 block text-sm font-medium">
            Nom
          </label>
          <input
            id={`name-${product?.id ?? "new"}`}
            required
            maxLength={180}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="Clavier mécanique"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`description-${product?.id ?? "new"}`}
            className="mb-1 block text-sm font-medium"
          >
            Description
          </label>
          <textarea
            id={`description-${product?.id ?? "new"}`}
            rows={2}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
            placeholder="87 touches, switches bleus"
          />
        </div>

        <div>
          <label htmlFor={`price-${product?.id ?? "new"}`} className="mb-1 block text-sm font-medium">
            Prix (€)
          </label>
          <input
            id={`price-${product?.id ?? "new"}`}
            type="number"
            required
            min="0"
            // L'API stocke le prix en NUMERIC(12,2) : deux décimales au plus.
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={inputClass}
            placeholder="49.90"
          />
        </div>

        <div>
          <label htmlFor={`stock-${product?.id ?? "new"}`} className="mb-1 block text-sm font-medium">
            Stock
          </label>
          <input
            id={`stock-${product?.id ?? "new"}`}
            type="number"
            required
            min="0"
            step="1"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className={inputClass}
            placeholder="25"
          />
        </div>
      </div>

      <ErrorMessage message={error} />

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Enregistrement…" : isEdit ? "Enregistrer" : "Créer le produit"}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-slate-300 px-4 py-2 text-sm transition hover:bg-slate-50"
          >
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}
