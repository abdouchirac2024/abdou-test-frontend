"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const { user, loading, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const pathname = usePathname();

  // L'administration a sa propre barre latérale et sa propre barre du
  // haut : empiler les deux navigations n'aurait aucun sens.
  if (pathname.startsWith("/admin")) {
    return null;
  }

  const linkClass = (href: string) =>
    `text-sm transition hover:text-slate-900 ${
      pathname === href ? "font-medium text-slate-900" : "text-slate-500"
    }`;

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-4">
        <Link href="/products" className="text-base font-semibold">
          Boutique
        </Link>

        <Link href="/products" className={linkClass("/products")}>
          Produits
        </Link>

        {user && (
          <Link href="/orders" className={linkClass("/orders")}>
            Mes commandes
          </Link>
        )}

        {isAdmin && (
          <Link href="/admin/products" className={linkClass("/admin/products")}>
            Administration
          </Link>
        )}

        <Link href="/cart" className={linkClass("/cart")}>
          Panier
          {totalItems > 0 && (
            <span className="ml-1.5 rounded-full bg-slate-900 px-1.5 py-0.5 text-xs font-medium text-white">
              {totalItems}
            </span>
          )}
        </Link>

        <div className="ml-auto flex items-center gap-4">
          {/* Tant que la session est en cours de lecture, on n'affiche ni
              « Connexion » ni l'email : afficher l'un puis l'autre ferait
              clignoter la barre à chaque chargement. */}
          {loading ? null : user ? (
            <>
              {/* Le nom est plus parlant que l'email ; l'email reste
                  accessible en infobulle pour lever toute ambiguïté. */}
              <span
                className="hidden text-sm text-slate-500 sm:inline"
                title={user.email}
              >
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
      </nav>
    </header>
  );
}
