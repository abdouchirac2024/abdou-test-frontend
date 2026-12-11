"use client";

import { useAuth } from "@/context/AuthContext";

/**
 * Barre supérieure de l'administration : titre de la page courante à
 * gauche, identité et déconnexion à droite.
 */
export function AdminTopbar({ title, subtitle }: { title: string; subtitle?: string }) {
  const { user, loading, logout } = useAuth();

  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-slate-200 bg-white px-6 py-4">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold">{title}</h1>
        {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
      </div>

      <div className="ml-auto flex items-center gap-3">
        {/* Rien tant que la session est en cours de lecture : afficher un
            état puis l'autre ferait clignoter la barre à chaque chargement. */}
        {loading ? null : user ? (
          <>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{user.fullName}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>

            <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
              {user.role}
            </span>

            <button
              type="button"
              onClick={logout}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-50"
            >
              Déconnexion
            </button>
          </>
        ) : null}
      </div>
    </header>
  );
}
