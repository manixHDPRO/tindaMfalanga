import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ColisForm } from "./colis-form";

export default async function NouveauColisPage() {
  const session = await getSession();
  const where = session?.agencyId ? { agencyId: session.agencyId } : {};
  const [clients, agencies] = await Promise.all([
    prisma.client.findMany({ where: { ...where, isBlocked: false }, orderBy: { lastName: "asc" } }),
    prisma.agency.findMany({ where: { isActive: true } }),
  ]);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Nouveau colis</h1>
        <p className="text-muted-foreground">Enregistrer un envoi de colis</p>
      </div>
      <ColisForm
        clients={clients}
        agencies={agencies}
        defaultAgencyId={session?.agencyId || undefined}
      />
    </div>
  );
}
