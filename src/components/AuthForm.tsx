"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

interface AuthFormProps {
  mode: "login" | "register";
}

/**
 * Formulaire commun à la connexion et à l'inscription : mêmes champs, mêmes
 * états, seul l'appel final diffère. Les dupliquer ferait dériver l'un des
 * deux à la première correction.
 */
export function AuthForm({ mode }: AuthFormProps) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    // Vérifié ici et non côté API : la confirmation ne lui est jamais
    // envoyée, elle n'existe que pour protéger l'utilisateur d'une faute
    // de frappe sur un champ qu'il ne peut pas relire.
    if (!isLogin && password !== passwordConfirmation) {
      setError("Les deux mots de passe ne correspondent pas");
      return;
    }

    setSubmitting(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(fullName, email, password);
      }

      // Si l'utilisateur a été renvoyé ici depuis une page protégée, on l'y
      // ramène ; sinon on l'emmène au catalogue.
      const redirectTo = searchParams.get("from") ?? "/products";
      router.push(redirectTo);
      router.refresh();
    } catch (cause) {
      // ApiError porte le message de l'API, champs fautifs compris.
      setError(
        cause instanceof ApiError
          ? cause.fullMessage
          : cause instanceof Error
            ? cause.message
            : "Une erreur est survenue",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="mb-1 text-2xl font-semibold">
        {isLogin ? "Connexion" : "Créer un compte"}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        {isLogin
          ? "Connectez-vous pour commander et suivre vos commandes."
          : "Quelques secondes suffisent."}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!isLogin && (
          <div>
            <label htmlFor="fullName" className="mb-1 block text-sm font-medium">
              Nom complet
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
              placeholder="Abdou Chirac"
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
            placeholder="vous@exemple.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            Mot de passe
          </label>
          <input
            id="password"
            type="password"
            // Indique au gestionnaire de mots de passe s'il doit proposer
            // un mot de passe existant ou en générer un nouveau.
            autoComplete={isLogin ? "current-password" : "new-password"}
            required
            minLength={isLogin ? undefined : 8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
            placeholder="••••••••"
          />
          {!isLogin && (
            <p className="mt-1 text-xs text-slate-500">8 caractères minimum.</p>
          )}
        </div>

        {!isLogin && (
          <div>
            <label htmlFor="passwordConfirmation" className="mb-1 block text-sm font-medium">
              Confirmer le mot de passe
            </label>
            <input
              id="passwordConfirmation"
              type="password"
              autoComplete="new-password"
              required
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
              placeholder="••••••••"
            />
          </div>
        )}

        <ErrorMessage message={error} />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? isLogin
              ? "Connexion…"
              : "Création…"
            : isLogin
              ? "Se connecter"
              : "Créer mon compte"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {isLogin ? "Pas encore de compte ? " : "Déjà un compte ? "}
        <Link
          href={isLogin ? "/register" : "/login"}
          className="font-medium text-slate-900 underline underline-offset-2"
        >
          {isLogin ? "Créer un compte" : "Se connecter"}
        </Link>
      </p>
    </div>
  );
}
