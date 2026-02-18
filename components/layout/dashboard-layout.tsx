import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getPermissionsForRole } from "@/lib/permissions";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { CaisseAlert } from "@/components/caisse-alert";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const permissions = await getPermissionsForRole(session.role);

  return (
    <div className="flex min-h-screen">
      <Sidebar permissions={permissions} />
      <div className="flex-1 flex flex-col md:ml-64">
        <Header />
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
      <CaisseAlert hasAgency={!!session.agencyId} />
    </div>
  );
}
