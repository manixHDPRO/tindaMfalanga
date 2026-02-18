import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { RapportsContent } from "./rapports-content";
import { prisma } from "@/lib/prisma";

export default async function RapportsPage() {
  const session = await requirePermission(PERMISSION_CODES.RAPPORTS);

  const agences = await prisma.agency.findMany({
    where: { isActive: true },
    select: { id: true, name: true, code: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Rapports d&apos;opérations</h1>
        <p className="text-muted-foreground">
          Consultez les statistiques par jour, mois, semestre ou année
        </p>
      </div>
      <RapportsContent agences={agences} defaultAgencyId={session.agencyId ?? undefined} />
    </div>
  );
}
