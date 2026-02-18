"use client";

import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

export function NotificationsToggle() {
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings/notifications")
      .then((r) => r.json())
      .then((data) => setEnabled(data.enabled ?? true))
      .catch(() => setEnabled(true))
      .finally(() => setLoading(false));
  }, []);

  async function handleChange(checked: boolean) {
    setSaving(true);
    try {
      const res = await fetch("/api/settings/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: checked }),
      });
      if (res.ok) {
        const data = await res.json();
        setEnabled(data.enabled);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement...
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between rounded-lg border p-4">
      <div className="space-y-0.5">
        <Label htmlFor="notifications-toggle" className="text-base font-medium">
          Envoi des messages (SMS / WhatsApp)
        </Label>
        <p className="text-sm text-muted-foreground">
          {enabled
            ? "Les clients reçoivent des notifications lors des transferts et colis."
            : "Les envois sont désactivés. Les notifications sont enregistrées mais non envoyées."}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        <Switch
          id="notifications-toggle"
          checked={enabled}
          onCheckedChange={handleChange}
          disabled={saving}
        />
      </div>
    </div>
  );
}
