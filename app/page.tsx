import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function HomePage() {
  const session = await getSession();
  if (session) redirect("/dashboard");
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <div className="text-center space-y-8 p-8">
        <h1 className="text-4xl font-bold text-emerald-800">TindaMfanga</h1>
        <p className="text-lg text-muted-foreground max-w-md">
          Plateforme professionnelle de gestion d&apos;agence de transferts d&apos;argent et envois de colis
        </p>
        <div className="flex gap-4 justify-center">
          <Button asChild size="lg">
            <Link href="/login">Connexion</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
