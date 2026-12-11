"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { api } from "@/lib/api";
import {
  clearSession,
  getServerSessionSnapshot,
  getSessionSnapshot,
  saveSession,
  subscribeToSession,
} from "@/lib/auth";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  /** Vrai tant que la session n'a pas été relue côté navigateur. */
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  /*
   * La session vit dans le localStorage, hors de React : useSyncExternalStore
   * est l'outil prévu pour ça. Il s'y abonne, en relit l'instantané et
   * redessine quand il change.
   *
   * L'instantané serveur vaut `undefined`, ce qui donne exactement la
   * sémantique de « chargement » : le rendu serveur et l'hydratation voient
   * la même valeur, puis React redessine avec la vraie session. Pas de
   * divergence d'hydratation, et pas d'appel à setState dans un effet.
   */
  const session = useSyncExternalStore(
    subscribeToSession,
    getSessionSnapshot,
    getServerSessionSnapshot,
  );

  const user = session?.user ?? null;
  const loading = session === undefined;

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login(email, password);
    saveSession(response.token, response.user, response.expiresIn);
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const response = await api.register(fullName, email, password);
    saveSession(response.token, response.user, response.expiresIn);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    router.push("/products");
    // Force le serveur à réévaluer les pages protégées.
    router.refresh();
  }, [router]);

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === "ADMIN", login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé à l'intérieur d'un AuthProvider");
  }
  return context;
}
