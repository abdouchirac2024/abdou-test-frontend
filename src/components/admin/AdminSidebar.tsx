"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Entrées de navigation de l'administration. */
const LINKS = [
  { href: "/admin", label: "Tableau de bord", icon: "grid" },
  { href: "/admin/products", label: "Produits", icon: "box" },
  { href: "/admin/orders", label: "Commandes", icon: "receipt" },
] as const;

function Icon({ name }: { name: (typeof LINKS)[number]["icon"] }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-4.5 w-4.5 shrink-0",
    "aria-hidden": true,
  };

  if (name === "grid") {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }

  if (name === "box") {
    return (
      <svg {...common}>
        <path d="M21 8 12 3 3 8v8l9 5 9-5Z" />
        <path d="m3 8 9 5 9-5" />
        <path d="M12 13v8" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M5 3v18l2.5-1.5L10 21l2-1.5L14 21l2.5-1.5L19 21V3Z" />
      <path d="M9 8h6" />
      <path d="M9 12h6" />
    </svg>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();

  /** Le tableau de bord ne doit pas s'allumer sur toutes les sous-pages. */
  function isActive(href: string) {
    return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  }

  return (
    <aside className="flex shrink-0 flex-col bg-slate-900 text-slate-300 lg:h-screen lg:w-60">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-sm font-semibold text-white">
          B
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">Boutique</p>
          <p className="text-xs text-slate-400">Administration</p>
        </div>
      </div>

      {/* Horizontale sur mobile, verticale à partir de lg : une barre
          latérale fixe mangerait tout l'écran sur un téléphone. */}
      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive(link.href) ? "page" : undefined}
            className={`flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm transition ${
              isActive(link.href)
                ? "bg-white/10 font-medium text-white"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon name={link.icon} />
            {link.label}
          </Link>
        ))}
      </nav>

      {/* Sortie explicite vers la partie publique : un administrateur reste
          un client, il doit pouvoir revenir à la boutique sans se déconnecter. */}
      <div className="mt-auto border-t border-white/10 px-3 py-3">
        <Link
          href="/products"
          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4.5 w-4.5 shrink-0"
            aria-hidden
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          Retour à la boutique
        </Link>
      </div>
    </aside>
  );
}
