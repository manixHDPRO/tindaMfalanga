import { prisma } from "@/lib/prisma";
import { requirePermission, PERMISSION_CODES } from "@/lib/permissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  ArrowRightLeft,
  Package,
  Users,
  TrendingUp,
  MessageSquare,
  ArrowRight,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NouveauTransfertModal } from "../transferts/nouveau-transfert-modal";
import { NouveauColisModal } from "../colis/nouveau-colis-modal";
import { RetraitRapide } from "./retrait-rapide";
import { DashboardCharts } from "./dashboard-charts";
import { getSmsBalance } from "@/lib/sms-balance";

export default async function DashboardPage() {
  const session = await requirePermission(PERMISSION_CODES.DASHBOARD);
  const agencyFilter = session?.agencyId ? { agencyId: session.agencyId } : {};
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const isCaissier = session.role === "CAISSIER";

  if (isCaissier) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Tableau de bord</h1>
          <p className="text-muted-foreground">
            Bienvenue, <span className="font-medium text-foreground">{session?.name}</span>
          </p>
        </div>
        <RetraitRapide />
      </div>
    );
  }

  const todayFilter = { createdAt: { gte: todayStart } };
  const transfertsWhere = { ...agencyFilter, ...todayFilter };
  const colisWhere = { ...agencyFilter, ...todayFilter };

  const [
    transfertsCount,
    colisCount,
    clientsCount,
    statsToday,
    smsBalance,
    recentTransferts,
  ] = await Promise.all([
    prisma.transfert.count({ where: transfertsWhere }),
    prisma.colis.count({ where: colisWhere }),
    prisma.client.count({ where: agencyFilter }),
    prisma.transfert.aggregate({
      where: {
        ...agencyFilter,
        createdAt: { gte: todayStart },
        status: { in: ["EMIS", "RETIRE", "DISPONIBLE"] },
      },
      _sum: { amount: true, fee: true },
    }),
    getSmsBalance(),
    prisma.transfert.findMany({
      where: transfertsWhere,
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { expediteur: true, beneficiaire: true },
    }),
  ]);

  const todayCa = (statsToday._sum.amount || 0) + (statsToday._sum.fee || 0);

  const statsCards = [
    {
      label: "Transferts",
      value: transfertsCount,
      icon: ArrowRightLeft,
      href: "/transferts",
      gradient: "from-emerald-500/20 to-emerald-600/5 dark:from-emerald-500/15 dark:to-emerald-600/5",
      iconBg: "bg-emerald-500/15",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Colis",
      value: colisCount,
      icon: Package,
      href: "/colis",
      gradient: "from-blue-500/20 to-blue-600/5 dark:from-blue-500/15 dark:to-blue-600/5",
      iconBg: "bg-blue-500/15",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Clients",
      value: clientsCount,
      icon: Users,
      href: "/clients",
      gradient: "from-amber-500/20 to-amber-600/5 dark:from-amber-500/15 dark:to-amber-600/5",
      iconBg: "bg-amber-500/15",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Tableau de bord
        </h1>
        <p className="text-muted-foreground">
          Bienvenue, <span className="font-medium text-foreground">{session?.name}</span>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href}>
              <Card className={`group relative overflow-hidden border border-border/50 bg-gradient-to-br ${s.gradient} shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5`}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {s.label}
                  </CardTitle>
                  <div className={`rounded-lg p-2 ${s.iconBg} ${s.iconColor}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{s.value.toLocaleString("fr-FR")}</div>
                  <p className="mt-1 flex items-center text-xs text-muted-foreground group-hover:text-primary">
                    Voir les détails
                    <ArrowRight className="ml-1 h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}

        <Card className="overflow-hidden border border-emerald-200/50 dark:border-emerald-800/30 bg-gradient-to-br from-emerald-500/25 to-emerald-700/10 dark:from-emerald-500/20 dark:to-emerald-700/10 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
              CA aujourd&apos;hui
            </CardTitle>
            <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-800 dark:text-emerald-100">
              {formatCurrency(todayCa)}
            </div>
            <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80 mt-1">
              Dont frais: {formatCurrency(statsToday._sum.fee || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="overflow-hidden border border-violet-200/50 dark:border-violet-800/30 bg-gradient-to-br from-violet-500/15 to-violet-600/5 dark:from-violet-500/10 dark:to-violet-600/5">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-violet-800 dark:text-violet-200">
              Forfait SMS
            </CardTitle>
            <div className="rounded-lg bg-violet-500/15 p-2 text-violet-600 dark:text-violet-400">
              <MessageSquare className="h-5 w-5" />
            </div>
          </CardHeader>
          <CardContent>
            {smsBalance.provider ? (
              <>
                <div className="text-2xl font-bold text-violet-800 dark:text-violet-100">
                  {smsBalance.balance.toLocaleString("fr-FR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  {smsBalance.currency}
                </div>
                <p className="text-xs text-violet-700/80 dark:text-violet-300/80 mt-1">
                  Crédits restants ({smsBalance.provider})
                </p>
              </>
            ) : (
              <>
                <div className="text-sm font-medium text-amber-600 dark:text-amber-400">
                  {smsBalance.error}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Vérifiez la config. dans Paramètres</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border border-border/50 bg-gradient-to-br from-slate-500/10 to-slate-600/5 dark:from-slate-500/5 dark:to-slate-600/5">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Actions rapides
            </CardTitle>
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <Zap className="h-5 w-5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2">
              <NouveauTransfertModal defaultAgencyId={session?.agencyId || undefined}>
                <Button className="w-full">Nouveau transfert</Button>
              </NouveauTransfertModal>
              <NouveauColisModal defaultAgencyId={session?.agencyId || undefined}>
                <Button variant="outline" className="w-full">Nouveau colis</Button>
              </NouveauColisModal>
              <Button asChild variant="outline">
                <Link href="/clients">Nouveau client</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <RetraitRapide />

      <DashboardCharts />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Transferts récents</CardTitle>
            <CardDescription>5 dernières opérations</CardDescription>
          </CardHeader>
          <CardContent>
            {recentTransferts.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Aucun transfert</p>
            ) : (
              <div className="space-y-1">
                {recentTransferts.map((t) => (
                  <Link
                    key={t.id}
                    href={`/transferts/${t.id}`}
                    className="flex items-center justify-between rounded-lg px-3 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div>
                      <p className="font-medium">{t.reference}</p>
                      <p className="text-sm text-muted-foreground">
                        {t.expediteur.firstName} → {t.beneficiaire.firstName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatCurrency(t.amount, t.currency)}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(t.createdAt)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link href="/transferts">Voir tous les transferts</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Liens rapides</CardTitle>
            <CardDescription>Accès directs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/rapports">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Rapports
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/caisse">
                  <ArrowRightLeft className="mr-2 h-4 w-4" />
                  Caisse
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
