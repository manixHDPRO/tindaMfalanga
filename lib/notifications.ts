import { prisma } from "./prisma";
import { isNotificationsEnabled } from "./settings";

export type NotificationPayload = {
  type: string;
  recipient: string;
  channel: "SMS" | "WHATSAPP";
  content: string;
  reference?: string;
  transfertId?: string;
  colisId?: string;
};

export async function sendNotification(payload: NotificationPayload): Promise<void> {
  try {
    const enabled = await isNotificationsEnabled();
    if (!enabled) {
      await prisma.notification.create({
        data: {
          type: payload.type as any,
          channel: payload.channel as any,
          recipient: payload.recipient,
          content: payload.content,
          reference: payload.reference,
          transfertId: payload.transfertId,
          colisId: payload.colisId,
          status: "DESACTIVE",
        },
      });
      return;
    }

    const notification = await prisma.notification.create({
      data: {
        type: payload.type as any,
        channel: payload.channel as any,
        recipient: payload.recipient,
        content: payload.content,
        reference: payload.reference,
        transfertId: payload.transfertId,
        colisId: payload.colisId,
        status: "EN_ATTENTE",
      },
    });

    // Non bloquant: on répond vite à l'API métier, l'envoi part en arrière-plan.
    const notifId = notification.id;
    void dispatchNotification(payload)
      .then(async (result) => {
        try {
          await prisma.notification.update({
            where: { id: notifId },
            data: {
              status: result.success ? "ENVOYE" : "ECHOUE",
              sentAt: result.success ? new Date() : null,
              errorMessage: result.error || null,
            },
          });
        } catch (err: unknown) {
          if ((err as { code?: string })?.code !== "P2025") console.error("[Notification] Update:", err);
        }
      })
      .catch(async (e) => {
        const errMsg = e instanceof Error ? e.message : "Erreur d'envoi";
        try {
          await prisma.notification.update({
            where: { id: notifId },
            data: {
              status: "ECHOUE",
              sentAt: null,
              errorMessage: errMsg,
            },
          });
        } catch (err: unknown) {
          if ((err as { code?: string })?.code !== "P2025") console.error("[Notification] Update:", err);
        }
      });
  } catch (error) {
    console.error("[Notification] Erreur:", error);
  }
}

async function dispatchNotification(payload: NotificationPayload): Promise<{ success: boolean; error?: string }> {
  if (payload.channel === "SMS") {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER) {
      return sendSMSViaTwilio(payload.recipient, payload.content);
    }
    if (process.env.VONAGE_API_KEY && process.env.VONAGE_API_SECRET) {
      return sendSMSViaVonage(payload.recipient, payload.content);
    }
    if (process.env.SMS_API_URL) {
      const ok = await sendSMSGeneric(payload.recipient, payload.content);
      return { success: ok };
    }
  }
  if (payload.channel === "WHATSAPP" && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN) {
    return sendWhatsApp(payload.recipient, payload.content);
  }
  console.log("[Notification] En mode simulé:", payload.channel, payload.recipient, payload.content);
  return { success: true };
}

function formatE164(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return phone;
  if (digits.startsWith("0")) return "+243" + digits.slice(1);
  if (digits.startsWith("243") && digits.length >= 11) return "+" + digits;
  if (digits.startsWith("27") && digits.length >= 10) return "+" + digits;
  if (digits.startsWith("33") && digits.length >= 10) return "+" + digits;
  if (digits.startsWith("32") && digits.length >= 10) return "+" + digits;
  if (digits.startsWith("1") && digits.length >= 10) return "+" + digits;
  if (digits.startsWith("44") && digits.length >= 11) return "+" + digits;
  if (digits.length >= 10 && digits.length <= 15) return "+" + digits;
  if (digits.length === 9) return "+243" + digits;
  return "+" + digits;
}

async function sendSMSViaTwilio(to: string, content: string): Promise<{ success: boolean; error?: string }> {
  try {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_PHONE_NUMBER;
    if (!accountSid || !authToken || !from) {
      return { success: false, error: "Twilio non configuré (SID, Token ou numéro manquant)" };
    }

    const toE164 = formatE164(to);
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

    const body = new URLSearchParams({
      To: toE164,
      From: from,
      Body: content,
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${auth}`,
        },
        body: body.toString(),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      let errMsg = `Twilio ${res.status}`;
      try {
        const errJson = JSON.parse(errText);
        errMsg = errJson.message || errJson.error_message || errText.slice(0, 200);
      } catch {
        errMsg = errText.slice(0, 200) || errMsg;
      }
      console.error("[Twilio] Erreur:", res.status, errText);
      return { success: false, error: errMsg };
    }
    return { success: true };
  } catch (e) {
    const errMsg = e instanceof Error ? e.message : "Erreur réseau";
    console.error("[Twilio] Exception:", e);
    return { success: false, error: errMsg };
  }
}

async function sendSMSViaVonage(to: string, content: string): Promise<{ success: boolean; error?: string }> {
  try {
    const apiKey = process.env.VONAGE_API_KEY;
    const apiSecret = process.env.VONAGE_API_SECRET;
    const from = process.env.VONAGE_FROM || "TindaMfanga";
    if (!apiKey || !apiSecret) {
      return { success: false, error: "Vonage non configuré (API Key ou API Secret manquant)" };
    }

    const toE164 = formatE164(to);
    const body = new URLSearchParams({
      api_key: apiKey,
      api_secret: apiSecret,
      to: toE164,
      from: from,
      text: content,
    });

    const res = await fetch("https://rest.nexmo.com/sms/json", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!res.ok) {
      const errText = await res.text();
      let errMsg = `Vonage ${res.status}`;
      try {
        const errJson = JSON.parse(errText);
        const messages = errJson.messages;
        if (Array.isArray(messages) && messages[0]) {
          errMsg = messages[0]["error-text"] || messages[0].status || errText.slice(0, 200);
        } else {
          errMsg = errJson["error-text"] || errText.slice(0, 200);
        }
      } catch {
        errMsg = errText.slice(0, 200) || errMsg;
      }
      console.error("[Vonage] Erreur:", res.status, errText);
      return { success: false, error: errMsg };
    }

    const data = await res.json();
    const messages = data.messages || [];
    if (messages.length && messages[0].status !== "0") {
      const err = messages[0]["error-text"] || messages[0].status || "Échec";
      console.error("[Vonage] Erreur API:", err);
      return { success: false, error: err };
    }
    return { success: true };
  } catch (e) {
    const errMsg = e instanceof Error ? e.message : "Erreur réseau";
    console.error("[Vonage] Exception:", e);
    return { success: false, error: errMsg };
  }
}

async function sendSMSGeneric(to: string, content: string): Promise<boolean> {
  try {
    const res = await fetch(process.env.SMS_API_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: to.replace(/\D/g, ""),
        message: content,
        apiKey: process.env.SMS_API_KEY,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const WHATSAPP_LANG_FALLBACKS = ["fr", "fr_FR", "en_US", "en"];

async function sendWhatsApp(to: string, content: string): Promise<{ success: boolean; error?: string }> {
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || "notification_tindamfanga01";
  const primaryLang = process.env.WHATSAPP_TEMPLATE_LANG || "fr";
  if (!phoneId || !token) {
    return { success: false, error: "WhatsApp non configuré (PHONE_NUMBER_ID ou ACCESS_TOKEN manquant)" };
  }

  const toE164 = formatE164(to);
  const toDigits = toE164.replace(/\D/g, "");
  const body = content.slice(0, 998);

  const langToTry = [primaryLang, ...WHATSAPP_LANG_FALLBACKS.filter((l) => l !== primaryLang)];
  let lastError = "";
  const fetchTimeoutMs = 45000;

  for (const templateLang of langToTry) {
    const maxRetries = 2;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) await new Promise((r) => setTimeout(r, 2000));
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), fetchTimeoutMs);

        const res = await fetch(
        `https://graph.facebook.com/v21.0/${phoneId}/messages`,
        {
          signal: controller.signal,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: toDigits,
            type: "template",
            template: {
              name: templateName,
              language: { code: templateLang },
              components: [
                {
                  type: "body",
                  parameters: [{ type: "text", text: body }],
                },
              ],
            },
          }),
        }
        );

        clearTimeout(timeout);

        if (res.ok) return { success: true };

        const errText = await res.text();
        let errMsg = `WhatsApp API ${res.status}`;
        try {
          const errJson = JSON.parse(errText);
          errMsg = errJson.error?.message || errJson.error?.error_user_msg || errText.slice(0, 300);
        } catch {
          errMsg = errText.slice(0, 300) || errMsg;
        }
        lastError = errMsg;
        const is132001 = errText.includes("132001") || errMsg.includes("132001");
        if (!is132001) {
          console.error("[WhatsApp] Erreur:", res.status, errText);
          return { success: false, error: errMsg };
        }
        console.log(`[WhatsApp] Template ${templateName}/${templateLang} non trouvé, essai suivant...`);
        break;
      } catch (e) {
        const err = e instanceof Error ? e : new Error(String(e));
        lastError = err.name === "AbortError"
          ? `Délai dépassé (${fetchTimeoutMs / 1000} s) - vérifiez votre connexion`
          : err.message;
        if (err.cause instanceof Error) lastError += ` (${err.cause.message})`;
        const isRetryable =
          lastError.includes("Timeout") ||
          lastError.includes("fetch failed") ||
          lastError.includes("ECONNRESET") ||
          lastError.includes("ETIMEDOUT");
        if (isRetryable && attempt < maxRetries) {
          console.log(`[WhatsApp] Erreur réseau, nouvelle tentative ${attempt + 2}/${maxRetries + 1}...`);
        } else {
          return { success: false, error: lastError };
        }
      }
    }
  }

  return {
    success: false,
    error: lastError || "Template non trouvé. Créez le template dans Meta : nom exact « notification_tindamfanga01 », langue fr ou en_US.",
  };
}

export const templates = {
  transfertCreeBeneficiaire: (prenom: string, ref: string, montant: string, devise: string, agence: string, code: string) =>
    `Bonjour ${prenom}, un transfert de ${montant} ${devise} vous attend à ${agence}. Code de retrait: ${code}.`,
  transfertRetireExpediteur: (prenom: string, ref: string, montant: string, devise: string, beneficiaireNom: string) =>
    `Bonjour ${prenom}, le transfert ${ref} de ${montant} ${devise} envoyé à ${beneficiaireNom} vient d'être retiré par le bénéficiaire. Merci.`,
  transfertAnnule: (prenom: string, ref: string) =>
    `Bonjour ${prenom}, le transfert ${ref} a été annulé par l'agence. Contactez votre agence pour plus d'informations.`,
  colisEnregistreDestinataire: (prenom: string, code: string, agence: string) =>
    `Bonjour ${prenom}, un colis ${code} à votre nom a été enregistré. Suivi et retrait à ${agence}.`,
  colisArrive: (prenom: string, code: string, agence: string) =>
    `Bonjour ${prenom}, votre colis ${code} est arrivé à ${agence}. Présentez votre pièce d'identité pour le retrait.`,
  colisRetireExpediteur: (prenom: string, code: string, destinataireNom: string) =>
    `Bonjour ${prenom}, le colis ${code} envoyé à ${destinataireNom} vient d'être retiré par le destinataire. Merci.`,
  colisRappel: (prenom: string, code: string, agence: string) =>
    `Rappel: Bonjour ${prenom}, votre colis ${code} attend retrait à ${agence}.`,
};
