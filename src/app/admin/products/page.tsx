import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminProductTable } from "@/components/AdminProductTable";
import { ErrorMessage } from "@/components/ErrorMessage";
import { api } from "@/lib/api";
import { decodeJwtPayload, isExpired } from "@/lib/jwt";
import type { Page, Product } from "@/lib/types";

export const metadata = { title: "Administration des produits" };

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminProductsPage(props: PageProps<"/admin/products">) {
  const searchParams = await props.searchParams;
  const pageNumber = Number(first(searchParams.page) ?? 0);

  const token = (await cookies()).get("token")?.value;

  if (!token || isExpired(token)) {
    redirect("/login?from=/admin/products");
  }

  // Masquer la page à un USER n'est qu'un confort : l'API refuse de toute
  // façon ses écritures en 403. La vraie barrière est côté backend.
  if (decodeJwtPayload(token)?.role !== "ADMIN") {
    redirect("/products");
  }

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
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-1 text-2xl font-semibold">Administration des produits</h1>
      <p className="mb-6 text-sm text-slate-500">
        Créez, modifiez et supprimez les produits du catalogue.
      </p>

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
              href={`/admin/products?page=${data.page + 1}`}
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
