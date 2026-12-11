import { AddToCartButton } from "@/components/AddToCartButton";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const outOfStock = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <article className="flex flex-col rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="font-medium">{product.name}</h2>

      {product.description && (
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{product.description}</p>
      )}

      <p className="mt-4 text-lg font-semibold">{formatPrice(product.price)}</p>

      <p className="mt-1 text-xs">
        {outOfStock ? (
          <span className="font-medium text-red-600">Rupture de stock</span>
        ) : lowStock ? (
          // Un stock faible est signalé : c'est une information d'achat,
          // et elle rend visible le décrément après une commande.
          <span className="font-medium text-amber-600">
            Plus que {product.stock} en stock
          </span>
        ) : (
          <span className="text-slate-500">{product.stock} en stock</span>
        )}
      </p>

      {/* mt-auto colle le bouton en bas : les cartes d'une même ligne
          gardent leurs boutons alignés même si les descriptions diffèrent. */}
      <div className="mt-auto">
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}
