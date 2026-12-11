"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const { user, loading, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const pathname = usePathname();
  const [menuOuvert, setMenuOuvert] = useState(false);

  // L'administration a sa propre barre latérale et sa propre barre du
  // haut : empiler les deux navigations n'aurait aucun sens.
  if (pathname.startsWith("/admin")) {
    return null;
  }

  const linkClass = (href: string) =>
    `text-sm transition hover:text-slate-900 ${
      pathname === href ? "font-medium text-slate-900" : "text-slate-500"
    }`;

  /** Liens de navigation, partagés par l'affichage large et le menu replié. */
  const liens = [
    { href: "/products", label: "Produits", visible: true },
    { href: "/orders", label: "Mes commandes", visible: Boolean(user) },
    { href: "/admin", label: "Administration", visible: isAdmin },
  ].filter((lien) => lien.visible);

  // Fermer au clic plutôt que dans un effet sur le changement de route :
  // un setState dans un effet est précisément ce qu'ESLint refuse.
  const fermer = () => setMenuOuvert(false);

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-4">
        <Link href="/products" className="text-base font-semibold" onClick={fermer}>
          Boutique
        </Link>

        {/* Liens visibles seulement à partir de md : en dessous, ils
            passeraient sous le panier ou déborderaient de l'écran. */}
        <div className="hidden items-center gap-6 md:flex">
          {liens.map((lien) => (
            <Link key={lien.href} href={lien.href} className={linkClass(lien.href)}>
              {lien.label}
            </Link>
          ))}
        </div>

        {/* Le panier reste toujours atteignable, quelle que soit la largeur. */}
        <Link href="/cart" className={`${linkClass("/cart")} ml-auto md:ml-0`} onClick={fermer}>
          Panier
          {totalItems > 0 && (
            <span className="ml-1.5 rounded-full bg-slate-900 px-1.5 py-0.5 text-xs font-medium text-white">
              {totalItems}
            </span>
          )}
        </Link>

        <div className="ml-auto hidden items-center gap-4 md:flex">
          {loading ? null : user ? (
            <>
              <span className="hidden text-sm text-slate-500 lg:inline" title={user.email}>
                {user.fullName}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-50"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={linkClass("/login")}>
                Connexion
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-slate-700"
              >
                Créer un compte
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOuvert((ouvert) => !ouvert)}
          aria-expanded={menuOuvert}
          aria-controls="menu-mobile"
          aria-label={menuOuvert ? "Fermer le menu" : "Ouvrir le menu"}
          className="rounded-md border border-slate-300 p-2 transition hover:bg-slate-50 md:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            className="h-5 w-5"
            aria-hidden
          >
            {menuOuvert ? (
              <>
                <path d="m6 6 12 12" />
                <path d="M18 6 6 18" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </nav>

      {menuOuvert && (
        <div id="menu-mobile" className="border-t border-slate-200 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-3">
            {liens.map((lien) => (
              <Link
                key={lien.href}
                href={lien.href}
                className={linkClass(lien.href)}
                onClick={fermer}
              >
                {lien.label}
              </Link>
            ))}

            <div className="border-t border-slate-200 pt-3">
              {loading ? null : user ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm text-slate-500">{user.fullName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      fermer();
                      logout();
                    }}
                    className="shrink-0 rounded-md border border-slate-300 px-3 py-1.5 text-sm transition hover:bg-slate-50"
                  >
                    Déconnexion
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Link href="/login" className={linkClass("/login")} onClick={fermer}>
                    Connexion
                  </Link>
                  <Link
                    href="/register"
                    onClick={fermer}
                    className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-slate-700"
                  >
                    Créer un compte
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
