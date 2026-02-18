import { unstable_cache } from "next/cache";

export type SmsBalanceResult = {
  provider: "Vonage" | "Twilio";
  balance: number;
  currency: string;
  raw?: unknown;
} | {
  provider: null;
  error: string;
};

async function fetchSmsBalance(): Promise<SmsBalanceResult> {
  if (process.env.VONAGE_API_KEY && process.env.VONAGE_API_SECRET) {
    try {
      const url = `https://rest.nexmo.com/account/get-balance?api_key=${encodeURIComponent(process.env.VONAGE_API_KEY)}&api_secret=${encodeURIComponent(process.env.VONAGE_API_SECRET)}`;
      const res = await fetch(url);
      const data = (await res.json()) as { value?: number; balance?: number; currency?: string; "error-text"?: string };
      if (!res.ok || data["error-text"]) {
        return { provider: null, error: data["error-text"] || `Vonage: ${res.status}` };
      }
      const value = typeof data.value === "number" ? data.value : typeof data.balance === "number" ? data.balance : 0;
      return {
        provider: "Vonage",
        balance: value,
        currency: data.currency || "EUR",
        raw: data,
      };
    } catch (e) {
      return { provider: null, error: e instanceof Error ? e.message : "Erreur Vonage" };
    }
  }

  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Balance.json`,
        { headers: { Authorization: `Basic ${auth}` } }
      );
      const data = (await res.json()) as { balance?: string; currency?: string; message?: string };
      if (!res.ok) {
        return { provider: null, error: data.message || `Twilio: ${res.status}` };
      }
      const balance = parseFloat(data.balance || "0");
      return {
        provider: "Twilio",
        balance,
        currency: data.currency || "USD",
        raw: data,
      };
    } catch (e) {
      return { provider: null, error: e instanceof Error ? e.message : "Erreur Twilio" };
    }
  }

  return { provider: null, error: "Aucun fournisseur SMS configuré" };
}

/** Cache 60 secondes pour éviter des appels API externes à chaque chargement */
export async function getSmsBalance(): Promise<SmsBalanceResult> {
  return unstable_cache(fetchSmsBalance, ["sms-balance"], { revalidate: 60 })();
}
