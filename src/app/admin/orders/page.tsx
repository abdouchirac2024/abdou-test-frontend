import { cookies } from "next/headers";
import Link from "next/link";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { CancelOrderButton } from "@/components/CancelOrderButton";
import { ErrorMessage } from "@/components/ErrorMessage";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { api } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import type { Order, Page } from "@/lib/types";

export const metadata = { title: "Commandes" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminOrdersPage(props: PageProps<"/admin/orders">) {
  const searchParams = await props.searchParams;
  const pageNumber = Number(first(searchParams.page) ?? 0);

  // Le rôle est déjà vérifié par le layout de /admin.
  const token = (await cookies()).get("token")?.value;

  let data: Page<Order> | null = null;
  let error: string | null = null;

  try {
    data = await api.listOrders(
      Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0,
      20,
      token,
    );
  } catch {
    error = "Impossible de charger les commandes. Réessayez dans un instant.";
  }

  return (
    <>
      <AdminTopbar
        title="Commandes"
        subtitle={data ? `${data.totalElements} commande(s) au total` : undefined}
      />

      <div className="flex-1 overflow-y-auto p-6">
        {error && <ErrorMessage message={error} />}

        {data && data.content.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500">
            Aucune commande pour le moment.
          </p>
        )}

        <ul className="space-y-4">
          {data?.content.map((order) => (
            <li key={order.id} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-medium">Commande n° {order.id}</span>
                <OrderStatusBadge status={order.status} />
                <span className="text-sm text-slate-400">{formatDate(order.createdAt)}</span>
                <span className="ml-auto text-lg font-semibold">{formatPrice(order.total)}</span>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                {order.userFullName} <span className="text-slate-400">({order.userEmail})</span>
              </p>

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

              {/* L'API n'autorise l'annulation que depuis EN_ATTENTE. */}
              {order.status === "EN_ATTENTE" && <CancelOrderButton orderId={order.id} />}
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
                href={`/admin/orders?page=${data.page - 1}`}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm transition hover:bg-slate-50"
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
                href={`/admin/orders?page=${data.page + 1}`}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm transition hover:bg-slate-50"
              >
                Suivant
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
