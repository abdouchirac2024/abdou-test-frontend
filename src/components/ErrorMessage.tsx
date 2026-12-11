/** Bandeau d'erreur. Ne rend rien si aucun message n'est passé. */
export function ErrorMessage({ message }: { message?: string | null }) {
  if (!message) return null;

  return (
    <p
      // role="alert" fait annoncer le message par les lecteurs d'écran
      // dès son apparition.
      role="alert"
      className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
    >
      {message}
    </p>
  );
}
