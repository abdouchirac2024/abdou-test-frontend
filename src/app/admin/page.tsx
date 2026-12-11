import { cookies } from "next/headers";
import Link from "next/link";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { ErrorMessage } from "@/components/ErrorMessage";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import type { Order, Product } from "@/lib/types";

export const metadata = { title: "Tableau de bord" };

/** Carte de chiffre clé. */
function Stat({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "red" | "amber";
}) {
  const valueClass =
    accent === "red" ? "text-red-600" : accent === "amber" ? "text-amber-600" : "text-slate-900";

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-semibold ${valueClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default async function AdminDashboard() {
  const token = (await cookies()).get("token")?.value;

  let products: Product[] = [];
  let orders: Order[] = [];
  let totalProducts = 0;
  let totalOrders = 0;
  let error: string | null = null;

  try {
    // L'API plafonne la taille de page à 100 : ces chiffres portent donc
    // sur les 100 derniers éléments. Un vrai tableau de bord demanderait
    // des routes d'agrégation côté backend plutôt que ce comptage côté client.
    const [pageProduits, pageCommandes] = await Promise.all([
      api.listProducts({ page: 0, size: 100 }),
      api.listOrders(0, 100, token),
    ]);

    products = pageProduits.content;
    totalProducts = pageProduits.totalElements;
    orders = pageCommandes.content;
    totalOrders = pageCommandes.totalElements;
  } catch {
    error = "Impossible de charger les indicateurs. Réessayez dans un instant.";
  }

  const ruptures = products.filter((p) => p.stock === 0).length;
  const stockFaible = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const enAttente = orders.filter((o) => o.status === "EN_ATTENTE").length;
  const chiffreAffaires = orders
    .filter((o) => o.status !== "ANNULEE")
    .reduce((somme, o) => somme + o.total, 0);

  return (
    <>
      <AdminTopbar title="Tableau de bord" subtitle="Vue d'ensemble du catalogue et des commandes" />

      <div className="flex-1 overflow-y-auto p-6">
        {error && <ErrorMessage message={error} />}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Produits au catalogue" value={totalProducts} />
          <Stat
            label="En rupture"
            value={ruptures}
            hint={stockFaible > 0 ? `${stockFaible} autre(s) sous 5 unités` : undefined}
            accent={ruptures > 0 ? "red" : undefined}
          />
          <Stat
            label="Commandes"
            value={totalOrders}
            hint={enAttente > 0 ? `${enAttente} en attente` : "aucune en attente"}
            accent={enAttente > 0 ? "amber" : undefined}
          />
          <Stat
            label="Montant commandé"
            value={formatPrice(chiffreAffaires)}
            hint="commandes annulées exclues"
          />
        </div>

        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium">Dernières commandes</h2>
            <Link href="/admin/orders" className="text-sm text-slate-500 underline underline-offset-2">
              Tout voir
            </Link>
          </div>

          {orders.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
              Aucune commande pour le moment.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
              {orders.slice(0, 5).map((order) => (
                <li key={order.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <span className="font-medium">N° {order.id}</span>
                  <OrderStatusBadge status={order.status} />
                  <span className="text-slate-500">{order.userFullName}</span>
                  <span className="text-slate-400">{formatDate(order.createdAt)}</span>
                  <span className="ml-auto font-medium">{formatPrice(order.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-8">
          <h2 className="mb-3 font-medium">Stock à surveiller</h2>

          {products.filter((p) => p.stock <= 5).length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
              Aucun produit en tension de stock.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
              {products
                .filter((p) => p.stock <= 5)
                .sort((a, b) => a.stock - b.stock)
                .map((product) => (
                  <li key={product.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="font-medium">{product.name}</span>
                    <span className="text-slate-400">{formatPrice(product.price)}</span>
                    <span
                      className={`ml-auto font-medium ${
                        product.stock === 0 ? "text-red-600" : "text-amber-600"
                      }`}
                    >
                      {product.stock === 0 ? "Rupture" : `${product.stock} restant(s)`}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
