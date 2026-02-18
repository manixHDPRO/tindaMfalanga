"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Ban, CircleCheck, Shield } from "lucide-react";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  agencyId: string | null;
  agency: { name: string } | null;
};

type Agency = { id: string; name: string };

export function SectionUtilisateurs({ canManage, canManageRights }: { canManage: boolean; canManageRights?: boolean }) {
  const [users, setUsers] = useState<User[]>([]);
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [rightsOpen, setRightsOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [rightsForm, setRightsForm] = useState({ role: "CAISSIER", agencyId: "" });
  const [rightsSaving, setRightsSaving] = useState(false);
  const [rightsError, setRightsError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "CAISSIER",
    agencyId: "",
  });

  async function toggleActive(userId: string, current: boolean) {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !current }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erreur");
    }
  }

  function openRightsDialog(u: User) {
    setEditingUser(u);
    setRightsForm({
      role: u.role,
      agencyId: u.agencyId || "",
    });
    setRightsError("");
    setRightsOpen(true);
  }

  async function saveRights(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setRightsError("");
    setRightsSaving(true);
    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: rightsForm.role,
          agencyId: rightsForm.agencyId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setRightsOpen(false);
      setEditingUser(null);
      fetchData();
    } catch (err) {
      setRightsError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setRightsSaving(false);
    }
  }

  async function fetchData() {
    const [uRes, aRes] = await Promise.all([
      fetch("/api/users"),
      fetch("/api/agencies"),
    ]);
    if (uRes.ok) setUsers(await uRes.json());
    if (aRes.ok) setAgencies(await aRes.json());
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          agencyId: form.agencyId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setOpen(false);
      setForm({ name: "", email: "", password: "", role: "CAISSIER", agencyId: "" });
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  const roleLabels: Record<string, string> = {
    ADMIN: "Administrateur",
    SUPERVISEUR: "Superviseur",
    CAISSIER: "Caissier",
    COMPTABLE: "Comptable",
    AUDITEUR: "Auditeur",
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">Utilisateurs</CardTitle>
          <p className="text-sm text-muted-foreground">Agents et gestion des accès</p>
        </div>
        {canManage && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Nouvel utilisateur
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nouvel utilisateur</DialogTitle>
                <DialogDescription>Créez un compte pour un agent</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Nom complet</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      type="email"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Mot de passe</Label>
                  <Input
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    type="password"
                    minLength={6}
                    required
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Rôle</Label>
                    <Select value={form.role} onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(roleLabels).map(([v, l]) => (
                          <SelectItem key={v} value={v}>{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Agence</Label>
                    <Select value={form.agencyId} onValueChange={(v) => setForm((f) => ({ ...f, agencyId: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        {agencies.map((a) => (
                          <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Annuler
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Enregistrement..." : "Enregistrer"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Chargement...</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun utilisateur</p>
        ) : (
          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex justify-between items-center py-3 border-b last:border-0"
              >
                <div>
                  <p className="font-medium text-sm">{u.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {u.email} • {u.agency?.name || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {u.isActive ? (
                    <Badge variant="default" className="text-xs">{roleLabels[u.role] || u.role}</Badge>
                  ) : (
                    <Badge variant="destructive" className="text-xs">Bloqué</Badge>
                  )}
                  {canManageRights && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1"
                      onClick={() => openRightsDialog(u)}
                      title="Modifier les droits"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Modifier droits
                    </Button>
                  )}
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => toggleActive(u.id, u.isActive)}
                      title={u.isActive ? "Bloquer" : "Débloquer"}
                    >
                      {u.isActive ? (
                        <Ban className="h-4 w-4 text-amber-600" />
                      ) : (
                        <CircleCheck className="h-4 w-4 text-emerald-600" />
                      )}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={rightsOpen} onOpenChange={setRightsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier les droits</DialogTitle>
            <DialogDescription>
              {editingUser ? `Définir le rôle et l'agence pour ${editingUser.name}` : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveRights} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Rôle</Label>
                <Select value={rightsForm.role} onValueChange={(v) => setRightsForm((f) => ({ ...f, role: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(roleLabels).map(([v, l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Agence</Label>
                <Select value={rightsForm.agencyId || "__none__"} onValueChange={(v) => setRightsForm((f) => ({ ...f, agencyId: v === "__none__" ? "" : v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Aucune agence</SelectItem>
                    {agencies.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {rightsError && <p className="text-sm text-destructive">{rightsError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRightsOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={rightsSaving}>
                {rightsSaving ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
