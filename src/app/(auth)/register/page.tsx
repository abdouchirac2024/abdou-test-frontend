import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { Spinner } from "@/components/Spinner";

export const metadata = { title: "Créer un compte" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <AuthForm mode="register" />
    </Suspense>
  );
}
