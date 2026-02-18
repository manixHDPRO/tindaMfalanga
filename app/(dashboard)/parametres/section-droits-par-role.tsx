"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PERMISSIONS, ROLES, PERMISSION_CODES } from "@/lib/permissions-constants";
import { Shield } from "lucide-react";

const roleLabels: Record<string, string> = {
  ADMIN: "Administrateur",
  SUPERVISEUR: "Superviseur",
  CAISSIER: "Caissier",
  COMPTABLE: "Comptable",
  AUDITEUR: "Auditeur",
};

const permissionOrder = Object.values(PERMISSION_CODES);

export function SectionDroitsParRole() {
  const [byRole, setByRole] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function fetchData() {
    try {
      const res = await fetch("/api/role-permissions");
      if (!res.ok) throw new Error("Erreur chargement");
      const data = await res.json();
      setByRole(data.byRole || {});
    } catch {
      setError("Impossible de charger les permissions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  function togglePermission(role: string, code: string) {
    setByRole((prev) => {
      const current = prev[role] || [];
      const has = current.includes(code);
      return {
        ...prev,
        [role]: has ? current.filter((c) => c !== code) : [...current, code],
      };
    });
  }

  async function saveRole(role: string) {
    setError("");
    setSaving(role);
    try {
      const res = await fetch("/api/role-permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          permissionCodes: byRole[role] || [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(null);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Chargement...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Shield className="h-5 w-5" />
          Droits par rôle
        </CardTitle>
        <CardDescription>
          Définissez quels menus chaque rôle peut voir. Les utilisateurs ne verront que les sections auxquelles leur rôle
          donne accès.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">{error}</p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-3 font-medium">Menu</th>
                {ROLES.map((role) => (
                  <th key={role} className="text-center py-2 px-2 font-medium">
                    {roleLabels[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissionOrder.map((code) => (
                <tr key={code} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="py-2 px-3">{PERMISSIONS[code as keyof typeof PERMISSIONS]?.label || code}</td>
                  {ROLES.map((role) => {
                    const hasPerm = (byRole[role] || []).includes(code);
                    const isAdminRole = role === "ADMIN";
                    return (
                      <td key={role} className="py-2 px-2 text-center">
                        {isAdminRole ? (
                          <Switch checked disabled className="pointer-events-none mx-auto" />
                        ) : (
                          <Switch
                            checked={hasPerm}
                            onCheckedChange={() => togglePermission(role, code)}
                            className="mx-auto"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          {ROLES.filter((r) => r !== "ADMIN").map((role) => (
            <Button
              key={role}
              size="sm"
              variant="outline"
              onClick={() => saveRole(role)}
              disabled={!!saving}
            >
              {saving === role ? "Enregistrement..." : `Enregistrer ${roleLabels[role]}`}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          L&apos;administrateur a toujours tous les droits. Modifiez une case puis cliquez sur &quot;Enregistrer
          [rôle]&quot; pour appliquer.
        </p>
      </CardContent>
    </Card>
  );
}
