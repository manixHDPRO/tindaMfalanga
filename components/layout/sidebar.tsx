"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ArrowRightLeft,
  Package,
  Banknote,
  Bell,
  Settings,
  LogOut,
  FileBarChart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PERMISSION_CODES } from "@/lib/permissions-constants";

const hrefToIcon: Record<string, React.ComponentType<{ className?: string }>> = {
  "/dashboard": LayoutDashboard,
  "/clients": Users,
  "/transferts": ArrowRightLeft,
  "/colis": Package,
  "/caisse": Banknote,
  "/rapports": FileBarChart,
  "/notifications": Bell,
  "/parametres": Settings,
};

const hrefToPermission: Record<string, string> = {
  "/dashboard": PERMISSION_CODES.DASHBOARD,
  "/clients": PERMISSION_CODES.CLIENTS,
  "/transferts": PERMISSION_CODES.TRANSFERTS,
  "/colis": PERMISSION_CODES.COLIS,
  "/caisse": PERMISSION_CODES.CAISSE,
  "/rapports": PERMISSION_CODES.RAPPORTS,
  "/notifications": PERMISSION_CODES.NOTIFICATIONS,
  "/parametres": PERMISSION_CODES.PARAMETRES,
};

const defaultNavItems = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/transferts", label: "Transferts", icon: ArrowRightLeft },
  { href: "/colis", label: "Colis", icon: Package },
  { href: "/caisse", label: "Caisse", icon: Banknote },
  { href: "/rapports", label: "Rapports", icon: FileBarChart },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/parametres", label: "Paramètres", icon: Settings },
];

export function Sidebar({ permissions }: { permissions: string[] }) {
  const pathname = usePathname();
  const navItems =
    permissions.length > 0
      ? defaultNavItems.filter((item) => permissions.includes(hrefToPermission[item.href]))
      : defaultNavItems.filter((item) => item.href === "/dashboard");

  return (
    <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-64 flex-col border-r bg-card">
      <div className="p-6 border-b">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-emerald-700">
          <span className="text-xl">TindaMfanga</span>
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t">
        <form action="/api/auth/logout" method="POST">
          <Button variant="ghost" className="w-full justify-start" type="submit">
            <LogOut className="h-5 w-5 mr-3" />
            Déconnexion
          </Button>
        </form>
      </div>
    </aside>
  );
}
