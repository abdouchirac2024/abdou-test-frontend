/**
 * Message d'erreur rattaché à un champ.
 *
 * <p>L'identifiant est celui que le champ désigne par `aria-describedby` :
 * un lecteur d'écran annonce alors le message en même temps que le champ,
 * au lieu de le laisser isolé en bas du formulaire.
 */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className="mt-1 text-sm text-red-700">
      {message}
    </p>
  );
}
