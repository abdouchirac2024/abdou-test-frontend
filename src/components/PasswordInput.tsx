"use client";

import { useState } from "react";

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  placeholder?: string;
  /** Marque le champ comme invalide pour les lecteurs d'écran. */
  invalid?: boolean;
  /** Identifiant du message d'erreur associé. */
  describedBy?: string;
  /** Appelée à la sortie du champ, pour vérifier la saisie. */
  onBlur?: (value: string) => void;
}

/**
 * Champ mot de passe avec bouton « afficher / masquer ».
 *
 * <p>Le champ reste en `type="password"` par défaut : c'est ce qui empêche
 * le navigateur de l'afficher en clair et les gestionnaires de mots de passe
 * de se tromper de champ. Le bouton bascule vers `type="text"` à la demande,
 * ce qui évite les erreurs de saisie sur un champ qu'on ne peut pas relire —
 * particulièrement utile sur mobile.
 */
export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  minLength,
  placeholder = "••••••••",
  invalid = false,
  describedBy,
  onBlur,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        required
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => onBlur?.(e.target.value)}
        placeholder={placeholder}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        // pr-11 réserve la place du bouton : sans cela, un mot de passe
        // long passerait sous l'icône.
        className={`w-full rounded-md border py-2 pl-3 pr-11 text-sm outline-none ${
          invalid
            ? "border-red-400 focus:border-red-500"
            : "border-slate-300 focus:border-slate-900"
        }`}
      />

      <button
        // type="button" est indispensable : par défaut un bouton dans un
        // formulaire le soumet, et cliquer sur l'œil enverrait la requête.
        type="button"
        onClick={() => setVisible((shown) => !shown)}
        // Le libellé change avec l'état, pour les lecteurs d'écran.
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={visible}
        // Non atteignable au clavier : la tabulation passe directement du
        // mot de passe au champ suivant, sans détour par l'icône.
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 transition hover:text-slate-700"
      >
        {visible ? (
          // Œil barré : l'action proposée est de masquer.
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
            <path d="M16.7 16.7A9.3 9.3 0 0 1 12 18c-5 0-9-6-9-6a16.7 16.7 0 0 1 4.3-4.9" />
            <path d="M9.9 4.2A9.3 9.3 0 0 1 12 4c5 0 9 6 9 6a16.9 16.9 0 0 1-2.2 2.9" />
            <path d="m3 3 18 18" />
          </svg>
        ) : (
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6Z" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        )}
      </button>
    </div>
  );
}
