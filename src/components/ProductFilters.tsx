"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

/**
 * Filtres du catalogue. L'état vit dans l'URL, pas dans le composant : une
 * recherche est ainsi partageable par lien, et les boutons Précédent /
 * Suivant du navigateur la rejouent correctement.
 */
export function ProductFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");

  function apply(event: React.FormEvent) {
    event.preventDefault();

    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    // Toute nouvelle recherche repart de la première page : rester en page 4
    // d'un résultat qui n'en compte plus qu'une afficherait une liste vide.

    router.push(`/products?${params.toString()}`);
  }

  function reset() {
    setSearch("");
    setMinPrice("");
    setMaxPrice("");
    router.push("/products");
  }

  const hasFilters = search !== "" || minPrice !== "" || maxPrice !== "";

  return (
    <form
      onSubmit={apply}
      className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4"
    >
      <div className="min-w-[14rem] flex-1">
        <label htmlFor="search" className="mb-1 block text-xs font-medium text-slate-600">
          Rechercher
        </label>
        <input
          id="search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Nom du produit"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="w-28">
        <label htmlFor="minPrice" className="mb-1 block text-xs font-medium text-slate-600">
          Prix min.
        </label>
        <input
          id="minPrice"
          type="number"
          min="0"
          step="0.01"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          placeholder="0"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="w-28">
        <label htmlFor="maxPrice" className="mb-1 block text-xs font-medium text-slate-600">
          Prix max.
        </label>
        <input
          id="maxPrice"
          type="number"
          min="0"
          step="0.01"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="—"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <button
        type="submit"
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
      >
        Filtrer
      </button>

      {hasFilters && (
        <button
          type="button"
          onClick={reset}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm transition hover:bg-slate-50"
        >
          Réinitialiser
        </button>
      )}
    </form>
  );
}
