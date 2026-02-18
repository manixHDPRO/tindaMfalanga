import { NextResponse } from "next/server";
import { requireAuth, hasRole } from "@/lib/auth";
import { isNotificationsEnabled, setNotificationsEnabled, getNotificationChannel, setNotificationChannel, type NotificationChannel } from "@/lib/settings";
import { logAudit } from "@/lib/audit";

export async function GET() {
  try {
    const session = await requireAuth();
    if (!hasRole(session, ["ADMIN"])) {
      return NextResponse.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });
    }
    const [enabled, channel] = await Promise.all([isNotificationsEnabled(), getNotificationChannel()]);
    return NextResponse.json({ enabled, channel });
  } catch (e) {
    console.error("[API settings/notifications GET]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAuth();
    if (!hasRole(session, ["ADMIN"])) {
      return NextResponse.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });
    }
    const body = await req.json();
    if (typeof body.enabled === "boolean") {
      await setNotificationsEnabled(body.enabled);
      await logAudit("NOTIFICATIONS_TOGGLE", "AppSetting", "notifications_enabled", {
        details: `Envoi des messages ${body.enabled ? "activé" : "désactivé"}`,
        userId: session.id,
        req,
      });
    }
    if (body.channel === "SMS" || body.channel === "WHATSAPP") {
      await setNotificationChannel(body.channel as NotificationChannel);
      await logAudit("NOTIFICATION_CHANNEL", "AppSetting", "notification_channel", {
        details: `Canal par défaut: ${body.channel}`,
        userId: session.id,
        req,
      });
    }
    const [enabled, channel] = await Promise.all([isNotificationsEnabled(), getNotificationChannel()]);
    return NextResponse.json({ enabled, channel });
  } catch (e) {
    console.error("[API settings/notifications PATCH]", e);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
