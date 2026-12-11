/**
 * Vérifications faites dans le navigateur, pour prévenir l'utilisateur
 * **avant** l'aller-retour serveur.
 *
 * <p>Elles ne remplacent rien : l'API revalide tout, et c'est elle qui fait
 * foi. N'importe qui peut appeler l'API directement sans passer par ce
 * formulaire. Ces règles sont donc un confort de saisie, pas une sécurité,
 * et elles restent volontairement alignées sur celles du backend pour ne pas
 * accepter ici ce qui sera refusé là-bas.
 */

/**
 * Forme attendue d'une adresse : quelque chose, un @, un domaine, un point,
 * une extension. Volontairement simple — la norme qui décrit une adresse
 * valide est inapplicable en pratique, et le seul moyen certain de vérifier
 * qu'une adresse existe est de lui envoyer un message.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateFullName(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return "Le nom est obligatoire";
  if (trimmed.length < 2) return "Le nom doit faire au moins 2 caractères";
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return "L'email est obligatoire";

  if (!trimmed.includes("@")) {
    // Erreur la plus fréquente : on la nomme au lieu d'un « email invalide »
    // qui laisse l'utilisateur chercher ce qui cloche.
    return "Il manque le @ — exemple : vous@gmail.com";
  }

  if (!EMAIL.test(trimmed)) {
    return "Adresse incomplète — exemple : vous@gmail.com";
  }

  return undefined;
}

export function validatePassword(value: string): string | undefined {
  if (value.length === 0) return "Le mot de passe est obligatoire";
  if (value.length < 8) return "Le mot de passe doit faire au moins 8 caractères";
  return undefined;
}

export function validateConfirmation(password: string, confirmation: string): string | undefined {
  if (confirmation.length === 0) return "Veuillez confirmer le mot de passe";
  if (password !== confirmation) return "Les deux mots de passe ne correspondent pas";
  return undefined;
}
