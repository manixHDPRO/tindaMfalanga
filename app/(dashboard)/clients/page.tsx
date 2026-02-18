import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { ClientsTable } from "./clients-table";
import { NouveauClientModal } from "./nouveau-client-modal";
import { Button } from "@/components/ui/button";

export default async function ClientsPage() {
  const session = await requirePermission(PERMISSION_CODES.CLIENTS);
  const where = session?.agencyId ? { agencyId: session.agencyId } : {};
  const [clients, agencies] = await Promise.all([
    prisma.client.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.agency.findMany({ where: { isActive: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Clients</h1>
          <p className="text-muted-foreground">Gestion des clients et KYC</p>
        </div>
        <NouveauClientModal
          agencies={agencies}
          defaultAgencyId={session?.agencyId || undefined}
        >
          <Button>Nouveau client</Button>
        </NouveauClientModal>
      </div>
      <ClientsTable clients={clients} />
    </div>
  );
}
