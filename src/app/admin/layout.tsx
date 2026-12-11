import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { decodeJwtPayload, isExpired } from "@/lib/jwt";

/**
 * Coquille de l'administration : barre latérale à gauche, contenu à droite.
 *
 * <p>Le contrôle du rôle est ici plutôt que répété dans chaque page : toute
 * route ajoutée sous /admin en hérite, on ne peut donc pas en oublier une.
 * Ce n'est qu'un confort d'affichage, l'API refusant de toute façon les
 * écritures d'un USER en 403.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get("token")?.value;

  if (!token || isExpired(token)) {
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
