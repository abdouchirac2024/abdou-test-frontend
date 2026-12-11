"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "@/lib/api";
import { clearSession, getStoredUser, getToken, isTokenExpired, saveSession } from "@/lib/auth";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  /** Vrai tant que la session n'a pas été relue au premier rendu. */
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Au premier rendu côté navigateur, on restaure la session éventuelle.
  // Le serveur ne connaît pas le localStorage : d'où ce passage par un effet,
  // et le drapeau `loading` qui évite d'afficher « déconnecté » par erreur.
  useEffect(() => {
    const token = getToken();
    if (token && !isTokenExpired(token)) {
      setUser(getStoredUser());
    } else if (token) {
      clearSession();
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login(email, password);
    saveSession(response.token, response.user, response.expiresIn);
    setUser(response.user);
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const response = await api.register(email, password);
    saveSession(response.token, response.user, response.expiresIn);
    setUser(response.user);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
    // refresh() force le serveur à réévaluer les pages protégées.
    router.push("/products");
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
