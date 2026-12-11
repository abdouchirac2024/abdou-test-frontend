import Link from "next/link";

interface PaginationProps {
  page: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  /** Paramètres courants, conservés pour ne pas perdre les filtres. */
  params: Record<string, string>;
}

/**
 * Pagination en liens et non en boutons : chaque page a sa propre URL,
 * donc elle est partageable, indexable et rejouable avec le bouton
 * Précédent du navigateur.
 */
export function Pagination({ page, totalPages, first, last, params }: PaginationProps) {
  if (totalPages <= 1) return null;

  function hrefFor(target: number) {
    const query = new URLSearchParams(params);
    query.set("page", String(target));
    return `/products?${query.toString()}`;
  }

  const buttonClass =
    "rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-50";
  const disabledClass =
    "rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-300 cursor-not-allowed";

  return (
    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Pagination">
      {first ? (
        <span className={disabledClass}>Précédent</span>
      ) : (
        <Link href={hrefFor(page - 1)} className={buttonClass}>
          Précédent
        </Link>
      )}

      <span className="text-sm text-slate-500">
        Page {page + 1} sur {totalPages}
      </span>

      {last ? (
        <span className={disabledClass}>Suivant</span>
      ) : (
        <Link href={hrefFor(page + 1)} className={buttonClass}>
          Suivant
        </Link>
      )}
    </nav>
  );
}
