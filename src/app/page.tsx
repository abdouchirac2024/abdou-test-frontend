import { redirect } from "next/navigation";

/** La racine n'a pas de contenu propre : le catalogue est la page d'accueil. */
export default function Home() {
  redirect("/products");
}
