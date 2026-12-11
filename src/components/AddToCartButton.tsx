"use client";

import { useState } from "react";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/lib/types";

/**
 * Seule partie interactive de la fiche produit. La carte reste un composant
 * serveur : seul ce bouton est envoyé au navigateur.
 */
export function AddToCartButton({ product }: { product: Product }) {
  const { add, lines } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const inCart = lines.find((line) => line.productId === product.id)?.quantity ?? 0;
  const outOfStock = product.stock === 0;
  // On n'ajoute pas au-delà du stock connu ; le backend tranchera de toute façon.
  const limitReached = inCart >= product.stock;

  function handleAdd() {
    add(product);
    setJustAdded(true);
    // Confirmation brève, puis retour au libellé normal.
    window.setTimeout(() => setJustAdded(false), 1200);
  }

  if (outOfStock) {
    return (
      <button
        type="button"
        disabled
        className="mt-4 w-full cursor-not-allowed rounded-md border border-slate-200 px-4 py-2 text-sm text-slate-400"
      >
        Indisponible
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={limitReached}
      className="mt-4 w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
    >
      {justAdded
        ? "Ajouté ✓"
        : limitReached
          ? `Stock atteint (${inCart})`
          : inCart > 0
            ? `Ajouter (${inCart} au panier)`
            : "Ajouter au panier"}
    </button>
  );
}
