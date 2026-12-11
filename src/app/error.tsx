"use client";

/**
 * Frontière d'erreur de l'application : elle rattrape ce qu'aucune page n'a
 * intercepté, pour qu'un incident n'affiche jamais une page blanche.
 *
 * <p>Elle doit être un composant client : React a besoin d'un composant
 * monté dans le navigateur pour rattraper l'erreur et proposer de réessayer.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Une erreur est survenue</h1>

      <p className="mt-3 text-sm text-slate-500">
        {/* En production, Next.js masque le message réel et ne transmet
            qu'un identifiant : on n'affiche donc jamais de détail technique
            qui renseignerait sur le fonctionnement interne. */}
        Le problème a été enregistré. Vous pouvez réessayer.
      </p>

      {error.digest && (
        <p className="mt-2 text-xs text-slate-400">Référence : {error.digest}</p>
      )}

      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
      >
        Réessayer
      </button>
    </main>
  );
}
