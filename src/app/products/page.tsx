import { Suspense } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Pagination } from "@/components/Pagination";
import { ProductCard } from "@/components/ProductCard";
import { ProductFilters } from "@/components/ProductFilters";
import { Spinner } from "@/components/Spinner";
import { api } from "@/lib/api";
import type { Page, Product } from "@/lib/types";

export const metadata = { title: "Produits" };

/** Première valeur utile d'un paramètre, qui peut arriver en double dans l'URL. */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ProductsPage(props: PageProps<"/products">) {
  // En Next 16, searchParams est asynchrone : la page devient dynamique,
  // ce qui est exactement ce qu'on veut pour un stock à jour.
  const searchParams = await props.searchParams;

  const search = first(searchParams.search) ?? "";
  const minPrice = first(searchParams.minPrice) ?? "";
  const maxPrice = first(searchParams.maxPrice) ?? "";
  const pageNumber = Number(first(searchParams.page) ?? 0);

  // Paramètres conservés par la pagination, filtres vides exclus.
  const currentParams: Record<string, string> = {};
  if (search) currentParams.search = search;
  if (minPrice) currentParams.minPrice = minPrice;
  if (maxPrice) currentParams.maxPrice = maxPrice;

  let data: Page<Product> | null = null;
  let error: string | null = null;

  try {
    data = await api.listProducts({
      search,
      minPrice,
      maxPrice,
      page: Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 0,
      size: 9,
    });
  } catch (cause) {
    // On intercepte plutôt que de laisser remonter : l'utilisateur garde la
    // barre de navigation et ses filtres, et peut simplement réessayer.
    error = cause instanceof Error ? cause.message : "Impossible de charger le catalogue";
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-1 text-2xl font-semibold">Produits</h1>
      <p className="mb-6 text-sm text-slate-500">
        {data ? `${data.totalElements} produit${data.totalElements > 1 ? "s" : ""}` : " "}
      </p>

      <Suspense fallback={<Spinner label="Chargement des filtres…" />}>
        <ProductFilters />
      </Suspense>

      {error && <ErrorMessage message={error} />}

      {data && data.content.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
          Aucun produit ne correspond à votre recherche.
        </p>
      )}

      {data && data.content.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.content.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            first={data.first}
            last={data.last}
            params={currentParams}
          />
        </>
      )}
    </main>
  );
}
