import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CancelOrderButton } from "@/components/CancelOrderButton";
import { ErrorMessage } from "@/components/ErrorMessage";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { decodeJwtPayload } from "@/lib/jwt";
import type { Order, Page } from "@/lib/types";

export const metadata = { title: "Mes commandes" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function OrdersPage(props: PageProps<"/orders">) {
  const searchParams = await props.searchParams;
  const pageNumber = Number(first(searchParams.page) ?? 0);

  // cookies() est asynchrone en Next 16. Le jeton y est écrit à la connexion
  // précisément pour que le serveur puisse travailler sans le localStorage.
  const token = (await cookies()).get("token")?.value;

  // Présence seulement : la date d'expiration est vérifiée par le proxy,
  // qui s'exécute avant le rendu. La revérifier ici lirait l'heure
  // courante, ce que Next.js refuse pendant le prérendu.
  if (!token) {
    redirect("/login?from=/orders");
  }

  const isAdmin = decodeJwtPayload(token)?.role === "ADMIN";

  let data: Page<Order> | null = null;
  let error: string | null = null;

  try {
    data = await api.listOrders(
      Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0,
      10,
      token,
    );
  } catch {
    // Le jeton pouvait être révoqué ou le serveur injoignable : on affiche
    // le problème sans faire disparaître la page.
    error = "Impossible de charger vos commandes. Réessayez dans un instant.";
  }

  function hrefFor(target: number) {
    return `/orders?page=${target}`;
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-1 text-2xl font-semibold">
        {isAdmin ? "Toutes les commandes" : "Mes commandes"}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        {isAdmin
          ? "En tant qu'administrateur, vous voyez les commandes de tous les clients."
          : "Retrouvez vos commandes et leur statut."}
      </p>

      {error && <ErrorMessage message={error} />}

      {data && data.content.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
          <p className="text-sm text-slate-500">Aucune commande pour le moment.</p>
          <Link
            href="/products"
            className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Voir le catalogue
          </Link>
        </div>
      )}

      <ul className="space-y-4">
        {data?.content.map((order) => (
          <li key={order.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">Commande n° {order.id}</span>
              <OrderStatusBadge status={order.status} />
              <span className="text-sm text-slate-500">{formatDate(order.createdAt)}</span>
              <span className="ml-auto text-lg font-semibold">{formatPrice(order.total)}</span>
            </div>

            {/* L'ADMIN voit toutes les commandes : savoir de qui elles
                viennent lui est indispensable. */}
            {isAdmin && (
              <p className="mt-1 text-sm text-slate-500">
                Client : {order.userFullName}{" "}
                <span className="text-slate-400">({order.userEmail})</span>
              </p>
            )}

            <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
              {order.items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span>
                    {item.productName}
                    <span className="text-slate-400"> × {item.quantity}</span>
                  </span>
                  <span className="text-slate-600">{formatPrice(item.lineTotal)}</span>
                </li>
              ))}
            </ul>

            {/* L'API n'autorise l'annulation que depuis EN_ATTENTE : on
                n'affiche le bouton que dans ce cas. */}
            {order.status === "EN_ATTENTE" && <CancelOrderButton orderId={order.id} />}

            {order.status === "ANNULEE" && (
              <p className="mt-4 text-sm text-slate-400">
                Commande annulée, le stock a été remis en vente.
              </p>
            )}
          </li>
        ))}
      </ul>

      {data && data.totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Pagination">
          {data.first ? (
            <span className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-300">
              Précédent
            </span>
          ) : (
            <Link
              href={hrefFor(data.page - 1)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-50"
            >
              Précédent
            </Link>
          )}

          <span className="text-sm text-slate-500">
            Page {data.page + 1} sur {data.totalPages}
          </span>

          {data.last ? (
            <span className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-300">
              Suivant
            </span>
          ) : (
            <Link
              href={hrefFor(data.page + 1)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-50"
            >
              Suivant
            </Link>
          )}
        </nav>
      )}
    </main>
  );
}
