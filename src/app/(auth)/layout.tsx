/** Mise en page centrée, commune à la connexion et à l'inscription. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full rounded-lg border border-slate-200 bg-white p-8 shadow-sm sm:max-w-md">
        {children}
      </div>
    </main>
  );
}
