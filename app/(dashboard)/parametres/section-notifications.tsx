"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MessageSquare, Phone, Loader2 } from "lucide-react";
import { NotificationsToggle } from "./notifications-toggle";

export function SectionNotifications({ canManageNotifications }: { canManageNotifications?: boolean }) {
  const [channel, setChannel] = useState<"SMS" | "WHATSAPP">("SMS");
  const [channelLoading, setChannelLoading] = useState(true);
  const [channelSaving, setChannelSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings/notifications")
      .then((r) => r.json())
      .then((data) => setChannel(data.channel === "WHATSAPP" ? "WHATSAPP" : "SMS"))
      .catch(() => {})
      .finally(() => setChannelLoading(false));
  }, []);

  async function handleChannelChange(value: string) {
    if (value !== "SMS" && value !== "WHATSAPP") return;
    setChannelSaving(true);
    try {
      const res = await fetch("/api/settings/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: value }),
      });
      if (res.ok) {
        const data = await res.json();
        setChannel(data.channel === "WHATSAPP" ? "WHATSAPP" : "SMS");
      }
    } finally {
      setChannelSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {canManageNotifications && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Activation des envois</CardTitle>
              <p className="text-sm text-muted-foreground">
                Seul l&apos;administrateur peut activer ou désactiver l&apos;envoi des messages aux clients.
              </p>
            </CardHeader>
            <CardContent>
              <NotificationsToggle />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Canal par défaut</CardTitle>
              <p className="text-sm text-muted-foreground">
                Choisissez SMS ou WhatsApp pour les notifications aux clients. Configurez le canal choisi ci-dessous.
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                {channelLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                ) : (
                  <>
                    <Label htmlFor="channel-select">Canal</Label>
                    <Select value={channel} onValueChange={handleChannelChange} disabled={channelSaving}>
                      <SelectTrigger id="channel-select" className="w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SMS">SMS (Vonage/Twilio)</SelectItem>
                        <SelectItem value="WHATSAPP">WhatsApp Business</SelectItem>
                      </SelectContent>
                    </Select>
                    {channelSaving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Canaux de notification</CardTitle>
          <p className="text-sm text-muted-foreground">
            Configuration des envois SMS et WhatsApp aux clients
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-4 p-4 rounded-lg border">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100">
              <Phone className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="font-medium text-sm">SMS via Vonage ou Twilio</p>
              <p className="text-xs text-muted-foreground mt-1">
                <strong>Vonage</strong> (actuel) — dans <code className="bg-muted px-1 rounded">.env</code> :
              </p>
              <ul className="text-xs text-muted-foreground mt-2 font-mono space-y-1">
                <li>VONAGE_API_KEY</li>
                <li>VONAGE_API_SECRET</li>
                <li>VONAGE_FROM</li>
              </ul>
              <p className="text-xs text-muted-foreground mt-2">
                <strong>Twilio</strong> : TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-4 rounded-lg border">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100">
              <MessageSquare className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-sm">WhatsApp Business API (Meta)</p>
              <p className="text-xs text-muted-foreground mt-1">
                Ajoutez dans <code className="bg-muted px-1 rounded">.env</code> :
              </p>
              <ul className="text-xs text-muted-foreground mt-2 font-mono space-y-1">
                <li>WHATSAPP_PHONE_NUMBER_ID="123456789012345"</li>
                <li>WHATSAPP_ACCESS_TOKEN="votre_token_permanent"</li>
              </ul>
              <p className="text-xs text-muted-foreground mt-2">
                Créer une app sur <a href="https://developers.facebook.com" className="underline">developers.facebook.com</a>, activer le produit WhatsApp → API Setup. Vous obtiendrez l&apos;ID du numéro et pourrez générer un token.
              </p>
              <p className="text-xs font-medium text-amber-800 mt-2">⚠️ Template obligatoire</p>
              <p className="text-xs text-amber-700 mt-1">
                Créez un modèle dans Meta : <strong>Connecter à WhatsApp</strong> → <strong>Modèles de message</strong>. Voir le modèle exact ci-dessous.
              </p>
            </div>
          </div>

          <div className="mt-4 p-4 rounded-lg border bg-muted/30">
            <p className="text-sm font-medium mb-2">Modèle de message WhatsApp (à créer dans Meta)</p>
            <div className="space-y-2 text-sm">
              <div className="flex gap-2">
                <span className="text-muted-foreground shrink-0 w-24">Nom :</span>
                <code className="font-mono bg-background px-2 py-0.5 rounded">notification_tindamfanga01</code>
              </div>
              <div className="flex gap-2">
                <span className="text-muted-foreground shrink-0 w-24">Catégorie :</span>
                <span>Utilitaire (Utility)</span>
              </div>
              <div className="flex gap-2">
                <span className="text-muted-foreground shrink-0 w-24">Langue :</span>
                <span>Français (fr) ou English (en_US)</span>
              </div>
              <div className="flex gap-2 items-start">
                <span className="text-muted-foreground shrink-0 w-24">Corps :</span>
                <code className="font-mono bg-background px-2 py-0.5 rounded">Notification : {`{{1}}`} — TindaMfanga</code>
              </div>
              <p className="text-xs text-amber-700 mt-1">
                Meta impose du texte avant et après la variable {`{{1}}`}.
              </p>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Exemple de variable {`{{1}}`} (à saisir dans « Exemples de variables ») :</p>
            <p className="text-xs font-mono bg-background p-2 rounded mt-1 break-words">
              Bonjour Jean, un transfert de 100000 CDF vous attend à Agence Kinshasa Centre. Code de retrait: 123456.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Sans configuration, les notifications sont simulées et enregistrées en base.
          </p>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 mt-4">
            <p className="text-xs font-medium text-amber-800">Envoi échoué (essai gratuit) ?</p>
            <ul className="text-xs text-amber-700 mt-1 space-y-1">
              <li>• Le numéro destinataire doit être dans <strong>Verified Caller IDs</strong> (Twilio)</li>
              <li>• Activez la RDC dans <strong>Messaging</strong> → <strong>Geo permissions</strong></li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Événements notifiés</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Transfert créé</li>
            <li>• Transfert disponible au retrait</li>
            <li>• Transfert retiré</li>
            <li>• Colis enregistré</li>
            <li>• Colis arrivé en agence</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
