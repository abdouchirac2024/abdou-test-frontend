import { clearSession, getToken, isTokenExpired } from "./auth";
import type {
  ApiErrorBody,
  AuthResponse,
  Order,
  Page,
  Product,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

/**
 * Erreur portant le format de l'API, pour que l'interface puisse réagir au
 * code (`INSUFFICIENT_STOCK`) et afficher le message destiné à l'humain.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: { field: string; message: string }[];

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = "ApiError";
    this.status = body.status;
    this.code = body.error;
    this.details = body.details ?? [];
  }

  /**
   * Erreurs rangées par champ, prêtes à être affichées sous l'input concerné.
   *
   * <p>Un même champ peut remonter plusieurs violations : un nom vide
   * déclenche à la fois « obligatoire » et « entre 2 et 120 caractères ».
   * On ne garde que la première, la plus parlante.
   */
  get fieldErrors(): Record<string, string> {
    const parChamp: Record<string, string> = {};
    for (const detail of this.details) {
      if (!(detail.field in parChamp)) {
        parChamp[detail.field] = detail.message;
      }
    }
    return parChamp;
  }

  /**
   * Message complet, champs fautifs compris. Utilisé là où l'interface n'a
   * pas de champ à surligner : panier, administration, annulation.
   */
  get fullMessage(): string {
    const messages = Object.values(this.fieldErrors);
    if (messages.length === 0) return this.message;
    return `${this.message} : ${messages.join(", ")}`;
  }
}

/** Déclenché sur 401 pour que l'interface renvoie vers la connexion. */
export class SessionExpiredError extends Error {
  constructor() {
    super("Votre session a expiré, veuillez vous reconnecter");
    this.name = "SessionExpiredError";
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Joint le jeton. Les routes publiques s'en passent. */
  auth?: boolean;
  /**
   * Jeton fourni explicitement. Les composants serveur le lisent dans le
   * cookie : ils n'ont pas accès au localStorage du navigateur.
   */
  token?: string;
  signal?: AbortSignal;
  /**
   * Stratégie de cache de Next.js côté serveur. Par défaut, une route
   * prérendue au build ne rappellerait l'API qu'une fois : le stock affiché
   * serait alors figé à la date du déploiement.
   */
  cache?: RequestCache;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = false, signal, cache, token: explicitToken } = options;
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = explicitToken ?? getToken();

    if (!token) {
      clearSession();
      throw new SessionExpiredError();
    }

    // Jeton déjà expiré : inutile d'appeler l'API pour récolter un 401.
    //
    // Uniquement dans le navigateur : cette vérification lit l'heure
    // courante, que Next.js refuse pendant le prérendu d'un composant
    // serveur. Côté serveur, le proxy a déjà écarté les jetons expirés
    // avant que la page ne soit rendue, et l'API tranche de toute façon.
    if (typeof window !== "undefined" && isTokenExpired(token)) {
      clearSession();
      throw new SessionExpiredError();
    }

    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      cache,
    });
  } catch (error) {
    // L'annulation volontaire d'une requête n'est pas une panne réseau.
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new Error(
      "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    );
  }

  // 401 : jeton absent, invalide ou expiré côté serveur. On vide la session
  // ici, au seul endroit qui voit passer toutes les réponses.
  if (response.status === 401) {
    clearSession();
    throw new SessionExpiredError();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (payload && typeof payload === "object" && "error" in payload) {
      throw new ApiError(payload as ApiErrorBody);
    }
    throw new Error(`Erreur inattendue du serveur (${response.status})`);
  }

  return payload as T;
}

/** Paramètres de recherche du catalogue, tous facultatifs. */
export interface ProductQuery {
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: number;
  size?: number;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    // Un filtre vide ne doit pas partir : l'API le traiterait comme une valeur.
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  }
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

export interface ProductPayload {
  name: string;
  description: string;
  price: number;
  stock: number;
}

export const api = {
  register: (fullName: string, email: string, password: string) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: { fullName, email, password },
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  listProducts: (query: ProductQuery = {}, signal?: AbortSignal) =>
    request<Page<Product>>(`/api/products${buildQuery({ ...query })}`, {
      signal,
      // Le stock change à chaque commande : jamais de réponse mise en cache.
      cache: "no-store",
    }),

  getProduct: (id: number) =>
    request<Product>(`/api/products/${id}`, { cache: "no-store" }),

  createProduct: (payload: ProductPayload) =>
    request<Product>("/api/products", { method: "POST", body: payload, auth: true }),

  updateProduct: (id: number, payload: ProductPayload) =>
    request<Product>(`/api/products/${id}`, { method: "PUT", body: payload, auth: true }),

  deleteProduct: (id: number) =>
    request<void>(`/api/products/${id}`, { method: "DELETE", auth: true }),

  createOrder: (items: { productId: number; quantity: number }[]) =>
    request<Order>("/api/orders", { method: "POST", body: { items }, auth: true }),

  listOrders: (page = 0, size = 10, token?: string) =>
    request<Page<Order>>(`/api/orders${buildQuery({ page, size })}`, {
      auth: true,
      token,
      // Statuts et stocks évoluent : jamais de réponse mise en cache.
      cache: "no-store",
    }),

  cancelOrder: (id: number) =>
    request<Order>(`/api/orders/${id}/cancel`, { method: "PATCH", auth: true }),
};
