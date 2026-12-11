/**
 * Lecture du contenu d'un JWT, **sans vérification de signature**.
 *
 * <p>Un JWT est simplement encodé, pas chiffré : son contenu est lisible par
 * tous. On s'en sert ici pour deux choses sans enjeu de sécurité : éviter un
 * appel voué à échouer quand le jeton est déjà expiré, et savoir quel menu
 * afficher. La seule vérification qui compte est celle du backend, seul
 * détenteur du secret de signature.
 */
export interface JwtPayload {
  sub?: string;
  role?: string;
  exp?: number;
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    // base64url -> base64 : le JWT remplace + et / par - et _.
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64)) as JwtPayload;
  } catch {
    return null;
  }
}

export function isExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now();
}
