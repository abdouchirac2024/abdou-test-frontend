import type { User } from "./types";

/**
 * Stockage du jeton.
 *
 * <p>Le jeton est écrit à la fois dans un cookie et dans le localStorage,
 * pour deux usages différents :
 * - le **cookie** est lisible par le proxy (côté serveur), qui peut ainsi
 *   rediriger vers la connexion avant même d'afficher une page protégée ;
 * - le **localStorage** est lu par le client API dans le navigateur.
 *
 * Ce n'est qu'un confort d'affichage : la seule vérification qui compte est
 * celle du backend, qui valide la signature du jeton à chaque requête.
 */

const TOKEN_KEY = "token";
const USER_KEY = "user";

export function saveSession(token: string, user: User, expiresInMs: number) {
  if (typeof window === "undefined") return;

  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  // SameSite=Lax : le cookie n'est pas envoyé lors des requêtes inter-sites,
  // ce qui limite le risque de CSRF. Secure dès qu'on n'est pas en local.
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const maxAge = Math.floor(expiresInMs / 1000);
  document.cookie = `${TOKEN_KEY}=${token}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function clearSession() {
  if (typeof window === "undefined") return;

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  // Max-Age=0 supprime le cookie immédiatement.
  document.cookie = `${TOKEN_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as User;
  } catch {
    // Donnée corrompue : on repart d'une session vide plutôt que de planter.
    clearSession();
    return null;
  }
}

/**
 * Lit la date d'expiration inscrite dans le jeton, sans vérifier sa signature.
 * C'est suffisant pour éviter un appel voué à échouer en 401 ; la validité
 * réelle reste établie par le backend, seul détenteur du secret.
 */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split(".")[1])) as { exp?: number };
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    // Jeton illisible : autant le considérer inutilisable.
    return true;
  }
}
