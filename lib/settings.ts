import { prisma } from "./prisma";

const KEY_NOTIFICATIONS_ENABLED = "notifications_enabled";
const KEY_LAST_BACKUP_AT = "lastBackupAt";
const KEY_NOTIFICATION_CHANNEL = "notification_channel"; // SMS | WHATSAPP

export type NotificationChannel = "SMS" | "WHATSAPP";

export async function isNotificationsEnabled(): Promise<boolean> {
  const row = await prisma.appSetting.findUnique({
    where: { key: KEY_NOTIFICATIONS_ENABLED },
  });
  if (!row) return true;
  return row.value === "true";
}

export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  await prisma.appSetting.upsert({
    where: { key: KEY_NOTIFICATIONS_ENABLED },
    create: { key: KEY_NOTIFICATIONS_ENABLED, value: enabled ? "true" : "false" },
    update: { value: enabled ? "true" : "false" },
  });
}

export async function getNotificationChannel(): Promise<NotificationChannel> {
  const row = await prisma.appSetting.findUnique({
    where: { key: KEY_NOTIFICATION_CHANNEL },
  });
  if (!row || (row.value !== "SMS" && row.value !== "WHATSAPP")) return "SMS";
  return row.value as NotificationChannel;
}

export async function setNotificationChannel(channel: NotificationChannel): Promise<void> {
  await prisma.appSetting.upsert({
    where: { key: KEY_NOTIFICATION_CHANNEL },
    create: { key: KEY_NOTIFICATION_CHANNEL, value: channel },
    update: { value: channel },
  });
}

/** Date de la dernière sauvegarde Supabase réussie (null si jamais) */
export async function getLastBackupAt(): Promise<Date | null> {
  const row = await prisma.appSetting.findUnique({
    where: { key: KEY_LAST_BACKUP_AT },
  });
  if (!row?.value) return null;
  const d = new Date(row.value);
  return isNaN(d.getTime()) ? null : d;
}
