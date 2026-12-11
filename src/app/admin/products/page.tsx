import Link from "next/link";
import { AdminProductTable } from "@/components/AdminProductTable";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { ErrorMessage } from "@/components/ErrorMessage";
import { api } from "@/lib/api";
import type { Page, Product } from "@/lib/types";

export const metadata = { title: "Produits" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminProductsPage(props: PageProps<"/admin/products">) {
  const searchParams = await props.searchParams;
  const pageNumber = Number(first(searchParams.page) ?? 0);

  // Jeton et rôle sont déjà vérifiés par le layout de /admin.
  let data: Page<Product> | null = null;
  let error: string | null = null;

  try {
    data = await api.listProducts({
      page: Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0,
      size: 20,
    });
  } catch {
    error = "Impossible de charger le catalogue. Réessayez dans un instant.";
  }

  return (
    <>
      <AdminTopbar
        title="Produits"
        subtitle={data ? `${data.totalElements} produit(s) au catalogue` : undefined}
      />

      <div className="flex-1 overflow-y-auto p-6">
        {error && <ErrorMessage message={error} />}

        {data && <AdminProductTable products={data.content} />}

        {data && data.totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Pagination">
            {data.first ? (
              <span className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-300">
                Précédent
              </span>
            ) : (
              <Link
                href={`/admin/products?page=${data.page - 1}`}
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
                href={`/admin/products?page=${data.page + 1}`}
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
