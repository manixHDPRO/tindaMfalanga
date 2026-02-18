import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { TransfertForm } from "./transfert-form";

export default async function NouveauTransfertPage() {
  const session = await getSession();
  const where = session?.agencyId ? { agencyId: session.agencyId } : {};
  const [clients, agencies] = await Promise.all([
    prisma.client.findMany({ where: { ...where, isBlocked: false }, orderBy: { lastName: "asc" } }),
    prisma.agency.findMany({ where: { isActive: true } }),
  ]);

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Nouveau transfert</h1>
        <p className="text-muted-foreground">Créer un transfert d&apos;argent</p>
      </div>
      <TransfertForm
        clients={clients}
        agencies={agencies}
        defaultAgencyId={session?.agencyId || undefined}
      />
    </div>
  );
}
