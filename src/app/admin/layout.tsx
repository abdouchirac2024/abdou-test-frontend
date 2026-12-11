import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { decodeJwtPayload } from "@/lib/jwt";

/**
 * Coquille de l'administration : barre latérale à gauche, contenu à droite.
 *
 * <p>Le contrôle du rôle est ici plutôt que répété dans chaque page : toute
 * route ajoutée sous /admin en hérite, on ne peut donc pas en oublier une.
 * Ce n'est qu'un confort d'affichage, l'API refusant de toute façon les
 * écritures d'un USER en 403.
 */
/*
 * Next.js signale qu'une route lisant les cookies hors d'une frontière
 * Suspense ne peut pas être prérendue, et propose soit de streamer, soit
 * de déclarer le blocage. On déclare le blocage, et volontairement :
 *
 * - le contrôle du rôle vit dans ce layout pour que toute route ajoutée
 *   sous /admin en hérite ; le déplacer dans chaque page rendrait possible
 *   d'en oublier une, ce qui est un bien plus gros risque qu'un rendu
 *   légèrement moins rapide ;
 * - l'administration est derrière une authentification : personne n'y
 *   arrive à froid depuis un moteur de recherche, et la coquille vide
 *   n'apporterait rien avant que les données ne soient là.
 */
export const instant = false;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get("token")?.value;

  // Présence seulement : la date d'expiration est vérifiée par le proxy,
  // qui s'exécute avant le rendu. La revérifier ici lirait l'heure
  // courante, ce que Next.js refuse pendant le prérendu.
  if (!token) {
    redirect("/login?from=/admin");
  }

  if (decodeJwtPayload(token)?.role !== "ADMIN") {
    redirect("/products");
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 lg:flex-row">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
