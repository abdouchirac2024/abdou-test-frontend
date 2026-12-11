"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { Product } from "@/lib/types";

/** Une ligne du panier : le produit et la quantité voulue. */
export interface CartLine {
  productId: number;
  name: string;
  price: number;
  /** Stock connu au moment de l'ajout, pour borner le sélecteur de quantité. */
  stock: number;
  quantity: number;
}

const STORAGE_KEY = "cart";

/*
 * Le panier survit au rechargement de la page : il vit dans le localStorage,
 * donc hors de React. Comme pour la session, on l'expose en store observable
 * lu par useSyncExternalStore, ce qui évite un setState dans un effet et
 * toute divergence d'hydratation.
 */
const listeners = new Set<() => void>();
let snapshot: CartLine[] = [];
let initialised = false;

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    // Donnée corrompue : on repart d'un panier vide plutôt que de planter.
    return [];
  }
}

function write(lines: CartLine[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  snapshot = lines;
  initialised = true;
  for (const listener of listeners) listener();
}

function refresh() {
  snapshot = read();
  initialised = true;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Un ajout fait dans un autre onglet se reflète ici.
  window.addEventListener("storage", refresh);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", refresh);
  };
}

function getSnapshot(): CartLine[] {
  if (!initialised) refresh();
  return snapshot;
}

/** `undefined` côté serveur : le panier n'y est pas connu. */
const EMPTY: CartLine[] = [];
function getServerSnapshot(): CartLine[] {
  return EMPTY;
}

interface CartContextValue {
  lines: CartLine[];
  totalItems: number;
  totalPrice: number;
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const lines = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const add = useCallback((product: Product, quantity = 1) => {
    const current = read();
    const existing = current.find((line) => line.productId === product.id);

    if (existing) {
      // Même produit ajouté deux fois : on cumule, sans dépasser le stock
      // connu. Le contrôle qui fait foi reste celui du backend.
      const merged = Math.min(existing.quantity + quantity, product.stock);
      write(
        current.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: merged, price: product.price, stock: product.stock }
            : line,
        ),
      );
      return;
    }

    write([
      ...current,
      {
        productId: product.id,
        name: product.name,
        price: product.price,
        stock: product.stock,
        quantity: Math.min(quantity, product.stock),
      },
    ]);
  }, []);

  const setQuantity = useCallback((productId: number, quantity: number) => {
    const current = read();
    if (quantity <= 0) {
      write(current.filter((line) => line.productId !== productId));
      return;
    }
    write(
      current.map((line) =>
        line.productId === productId
          ? { ...line, quantity: Math.min(quantity, line.stock) }
          : line,
      ),
    );
  }, []);

  const remove = useCallback((productId: number) => {
    write(read().filter((line) => line.productId !== productId));
  }, []);

  const clear = useCallback(() => write([]), []);

  const value = useMemo(() => {
    const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0);
    const totalPrice = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
    return { lines, totalItems, totalPrice, add, setQuantity, remove, clear };
  }, [lines, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart doit être utilisé à l'intérieur d'un CartProvider");
  }
  return context;
}
