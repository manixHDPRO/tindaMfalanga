"use client";

import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Loader2 } from "lucide-react";

type DayData = { date: string; label: string; ca: number; transferts: number; colis: number };
type MonthData = { label: string; transferts: number; colis: number; ca: number };
type Stats = {
  chart7days: DayData[];
  chart6months: MonthData[];
  todayBreakdown: {
    transfertsCrees: number;
    transfertsRetires: number;
    colisCrees: number;
    colisRetires: number;
  };
  todayCa: number;
};

const CHART_COLORS = {
  primary: "hsl(var(--primary))",
  emerald: "#10b981",
  blue: "#3b82f6",
  amber: "#f59e0b",
  violet: "#8b5cf6",
};

const PIE_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6"];

export function DashboardCharts() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const pieData = [
    { name: "Transferts créés", value: stats.todayBreakdown.transfertsCrees, color: PIE_COLORS[0] },
    { name: "Transferts retirés", value: stats.todayBreakdown.transfertsRetires, color: PIE_COLORS[1] },
    { name: "Colis créés", value: stats.todayBreakdown.colisCrees, color: PIE_COLORS[2] },
    { name: "Colis retirés", value: stats.todayBreakdown.colisRetires, color: PIE_COLORS[3] },
  ].filter((d) => d.value > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Chiffre d&apos;affaires - 7 derniers jours</CardTitle>
          <CardDescription>Évolution du CA (transferts)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.chart7days}>
                <defs>
                  <linearGradient id="caGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART_COLORS.emerald} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={CHART_COLORS.emerald} stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
                  formatter={(value: number) => [formatCurrency(value), "CA"]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label}
                />
                <Area type="monotone" dataKey="ca" stroke={CHART_COLORS.emerald} strokeWidth={2} fill="url(#caGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Activité - 6 derniers mois</CardTitle>
          <CardDescription>Transferts vs Colis</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.chart6months} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
                  formatter={(value: number, name: string) => [value, name === "transferts" ? "Transferts" : "Colis"]}
                />
                <Legend formatter={(value) => (value === "transferts" ? "Transferts" : "Colis")} />
                <Bar dataKey="transferts" name="transferts" fill={CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
                <Bar dataKey="colis" name="colis" fill={CHART_COLORS.blue} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {pieData.length > 0 && (
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader>
            <CardTitle>Répartition des opérations aujourd&apos;hui</CardTitle>
            <CardDescription>Vue d&apos;ensemble de l&apos;activité du jour</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, value }) => value > 0 ? `${name}: ${value}` : null}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
                    formatter={(value: number) => [value, "Opérations"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
