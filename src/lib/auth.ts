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

/** `undefined` signifie « session pas encore lue », côté serveur. */
export type Session = { user: User } | null;

const listeners = new Set<() => void>();
let snapshot: Session = null;
let initialised = false;

/**
 * L'instantané doit garder la même référence tant que la session ne change
 * pas : en recréer un à chaque lecture ferait boucler le rendu.
 */
function readSession(): Session {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    return null;
  }
  const user = getStoredUser();
  return user ? { user } : null;
}

function publish() {
  snapshot = readSession();
  initialised = true;
  for (const listener of listeners) listener();
}

export function subscribeToSession(listener: () => void): () => void {
  listeners.add(listener);
  // L'événement « storage » est émis dans les *autres* onglets : se
  // déconnecter ici déconnecte donc aussi les onglets déjà ouverts.
  window.addEventListener("storage", publish);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("storage", publish);
    }
  };
}

export function getSessionSnapshot(): Session {
  if (!initialised) publish();
  return snapshot;
}

/**
 * Instantané côté serveur. Il vaut `undefined` et non `null` pour distinguer
 * « pas encore lue » de « aucune session » : sans cela, l'interface
 * afficherait brièvement « déconnecté » à chaque chargement.
 */
export function getServerSessionSnapshot(): Session | undefined {
  return undefined;
}

export function saveSession(token: string, user: User, expiresInMs: number) {
  if (typeof window === "undefined") return;

  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  // SameSite=Lax : le cookie n'est pas envoyé lors des requêtes inter-sites,
  // ce qui limite le risque de CSRF. Secure dès qu'on n'est pas en local.
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const maxAge = Math.floor(expiresInMs / 1000);
  document.cookie = `${TOKEN_KEY}=${token}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;

  publish();
}

export function clearSession() {
  if (typeof window === "undefined") return;

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  // Max-Age=0 supprime le cookie immédiatement.
  document.cookie = `${TOKEN_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;

  publish();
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
