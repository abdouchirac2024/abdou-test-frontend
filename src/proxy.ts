import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decodeJwtPayload, isExpired } from "@/lib/jwt";

/**
 * Garde-barrière devant les pages protégées.
 *
 * <p>Ce fichier s'appelait `middleware.ts` jusqu'à Next.js 16, qui l'a
 * renommé en `proxy` : le terme « middleware » prêtait à confusion avec
 * celui d'Express. C'est la même fonctionnalité, et elle s'exécute avant le
 * rendu de la page.
 *
 * <p>Sans lui, une page protégée commence à être rendue puis se redirige
 * depuis le serveur, ce qui renvoie un 200 et fait apparaître brièvement sa
 * coquille. Ici, la redirection est immédiate et vaut un vrai 307.
 *
 * <p>Il ne vérifie que la présence et la date d'expiration du jeton, sans en
 * contrôler la signature : le proxy n'a pas le secret, et ce n'est pas son
 * rôle. Un jeton forgé passerait cette barrière mais serait rejeté par
 * l'API à la première requête. Le front ne fait que masquer des pages ;
 * la sécurité réelle est côté backend.
 */

/** Pages exigeant une session valide. */
const PROTECTED = ["/orders", "/admin"];

/** Pages exigeant en plus le rôle ADMIN. */
const ADMIN_ONLY = ["/admin"];

/** Pages à ne plus proposer à quelqu'un de déjà connecté. */
const AUTH_ONLY = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get("token")?.value;
  const signedIn = token !== undefined && !isExpired(token);

  if (PROTECTED.some((prefix) => pathname.startsWith(prefix)) && !signedIn) {
    const login = new URL("/login", request.url);
    // On mémorise la page demandée pour y revenir après connexion.
    login.searchParams.set("from", pathname + search);

    const response = NextResponse.redirect(login);
    // Le jeton expiré ne sert plus à rien : on le retire pour éviter de
    // repasser par ici à chaque navigation.
    if (token) response.cookies.delete("token");
    return response;
  }

  // Le rôle est tranché ici aussi, pas seulement dans le layout : sans
  // cela, la coquille de l'administration commence à être envoyée avant
  // que la redirection ne survienne.
  if (signedIn && ADMIN_ONLY.some((prefix) => pathname.startsWith(prefix))) {
    if (decodeJwtPayload(token!)?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/products", request.url));
    }
  }

  if (AUTH_ONLY.includes(pathname) && signedIn) {
    return NextResponse.redirect(new URL("/products", request.url));
  }

  return NextResponse.next();
}

export const config = {
  /*
   * On ne s'intercale que sur les pages, pas sur les ressources internes de
   * Next.js ni sur les fichiers statiques : les filtrer ici coûterait un
   * appel de proxy à chaque image chargée.
   */
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
