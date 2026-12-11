import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Spinner } from "@/components/Spinner";

export const metadata = { title: "Connexion" };

export default function LoginPage() {
  // useSearchParams impose une frontière Suspense : sans elle, la page
  // entière serait rendue dynamiquement.
  return (
    <Suspense fallback={<Spinner />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
