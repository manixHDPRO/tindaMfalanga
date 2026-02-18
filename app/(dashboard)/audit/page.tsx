import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuditContent } from "./audit-content";

export default async function AuditPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN" && session.role !== "AUDITEUR") {
    redirect("/dashboard");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Historique d&apos;audit</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Traçabilité des actions effectuées sur le système
        </p>
      </div>
      <AuditContent />
    </div>
  );
}
