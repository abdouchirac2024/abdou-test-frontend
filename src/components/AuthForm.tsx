"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { FieldError } from "@/components/FieldError";
import { PasswordInput } from "@/components/PasswordInput";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import {
  validateConfirmation,
  validateEmail,
  validateFullName,
  validatePassword,
} from "@/lib/validation";

interface AuthFormProps {
  mode: "login" | "register";
}

/** Ordre d'affichage des champs, qui est aussi l'ordre de recherche du focus. */
const FIELD_ORDER = ["fullName", "email", "password", "passwordConfirmation"] as const;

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

  /** Erreurs rattachées à un champ précis, renvoyées par l'API. */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /** Erreur sans champ identifiable : identifiants faux, serveur injoignable. */
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /**
   * Règle applicable à un champ, ou rien quand il n'y en a pas.
   * La connexion ne vérifie que la présence : imposer 8 caractères à
   * quelqu'un dont le mot de passe est plus ancien n'aurait pas de sens, et
   * cela révélerait la politique en vigueur.
   */
  function validate(name: string, value: string): string | undefined {
    switch (name) {
      case "fullName":
        return isLogin ? undefined : validateFullName(value);
      case "email":
        return validateEmail(value);
      case "password":
        return isLogin
          ? value.length === 0
            ? "Le mot de passe est obligatoire"
            : undefined
          : validatePassword(value);
      case "passwordConfirmation":
        return validateConfirmation(password, value);
      default:
        return undefined;
    }
  }

  /**
   * Vérifie à la sortie du champ, pas à chaque frappe : signaler « email
   * invalide » dès la première lettre tapée serait agressif et inutile.
   */
  function handleBlur(name: string, value: string) {
    const message = validate(name, value);
    setFieldErrors((current) => {
      const next = { ...current };
      if (message) {
        next[name] = message;
      } else {
        delete next[name];
      }
      return next;
    });
  }

  /**
   * Pendant la frappe, on ne fait que **retirer** une erreur déjà affichée
   * dès qu'elle est corrigée. On n'en ajoute jamais ici.
   */
  function handleChange(name: string, value: string) {
    setFieldErrors((current) => {
      if (!(name in current) || validate(name, value)) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  /**
   * Place le curseur sur le premier champ fautif. Sans cela, l'utilisateur
   * d'un lecteur d'écran entend qu'il y a une erreur sans savoir où aller,
   * et sur un formulaire long il faut remonter à la main.
   */
  function focusFirstError(errors: Record<string, string>) {
    const first = FIELD_ORDER.find((field) => field in errors);
    if (first) {
      document.getElementById(first)?.focus();
    }
  }

  function showErrors(errors: Record<string, string>, general: string | null) {
    setFieldErrors(errors);
    setFormError(general);
    focusFirstError(errors);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    // Dernier filet avant l'appel : l'utilisateur a pu soumettre au clavier
    // sans jamais quitter un champ, auquel cas aucune vérification de sortie
    // n'a eu lieu. L'API revalide de toute façon.
    const valeurs: Record<string, string> = isLogin
      ? { email, password }
      : { fullName, email, password, passwordConfirmation };

    const erreurs: Record<string, string> = {};
    for (const [nom, valeur] of Object.entries(valeurs)) {
      const message = validate(nom, valeur);
      if (message) erreurs[nom] = message;
    }

    if (Object.keys(erreurs).length > 0) {
      showErrors(erreurs, null);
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
      router.push(searchParams.get("from") ?? "/products");
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiError) {
        const errors = cause.fieldErrors;
        // L'API précise le champ fautif : on l'affiche sous lui plutôt que
        // de tout empiler dans un bandeau que l'utilisateur doit décoder.
        showErrors(errors, Object.keys(errors).length === 0 ? cause.message : null);
      } else {
        showErrors({}, cause instanceof Error ? cause.message : "Une erreur est survenue");
      }
      setSubmitting(false);
    }
  }

  /** Attributs communs à tous les champs texte, erreur comprise. */
  function fieldProps(name: string) {
    const invalid = name in fieldErrors;
    return {
      id: name,
      "aria-invalid": invalid,
      "aria-describedby": invalid ? `${name}-error` : undefined,
      className: `w-full rounded-md border px-3 py-2 text-sm outline-none ${
        invalid
          ? "border-red-400 focus:border-red-500"
          : "border-slate-300 focus:border-slate-900"
      }`,
    };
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

      {/* noValidate : la validation du navigateur afficherait des bulles
          natives en anglais, incohérentes avec les messages de l'API. */}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!isLogin && (
          <div>
            <label htmlFor="fullName" className="mb-1 block text-sm font-medium">
              Nom complet
            </label>
            <input
              {...fieldProps("fullName")}
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={120}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                handleChange("fullName", e.target.value);
              }}
              onBlur={(e) => handleBlur("fullName", e.target.value)}
              placeholder="Abdou Chirac"
            />
            <FieldError id="fullName-error" message={fieldErrors.fullName} />
          </div>
        )}

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">
            Email
          </label>
          <input
            {...fieldProps("email")}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              handleChange("email", e.target.value);
            }}
            onBlur={(e) => handleBlur("email", e.target.value)}
            placeholder="vous@gmail.com"
          />
          <FieldError id="email-error" message={fieldErrors.email} />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">
            Mot de passe
          </label>
          <PasswordInput
            id="password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              handleChange("password", value);
            }}
            onBlur={(value) => handleBlur("password", value)}
            // Indique au gestionnaire de mots de passe s'il doit proposer
            // un mot de passe existant ou en générer un nouveau.
            autoComplete={isLogin ? "current-password" : "new-password"}
            minLength={isLogin ? undefined : 8}
            invalid={"password" in fieldErrors}
            describedBy={"password" in fieldErrors ? "password-error" : undefined}
          />
          <FieldError id="password-error" message={fieldErrors.password} />
          {!isLogin && !fieldErrors.password && (
            <p className="mt-1 text-xs text-slate-500">
              8 caractères minimum. Évitez un mot de passe courant ou tiré de votre email.
            </p>
          )}
        </div>

        {!isLogin && (
          <div>
            <label htmlFor="passwordConfirmation" className="mb-1 block text-sm font-medium">
              Confirmer le mot de passe
            </label>
            <PasswordInput
              id="passwordConfirmation"
              value={passwordConfirmation}
              onChange={(value) => {
                setPasswordConfirmation(value);
                handleChange("passwordConfirmation", value);
              }}
              onBlur={(value) => handleBlur("passwordConfirmation", value)}
              autoComplete="new-password"
              invalid={"passwordConfirmation" in fieldErrors}
              describedBy={
                "passwordConfirmation" in fieldErrors ? "passwordConfirmation-error" : undefined
              }
            />
            <FieldError
              id="passwordConfirmation-error"
              message={fieldErrors.passwordConfirmation}
            />
          </div>
        )}

        {/* Réservé à ce qui ne vise aucun champ : identifiants refusés,
            trop de tentatives, serveur injoignable. */}
        <ErrorMessage message={formError} />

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
