import "server-only";

/**
 * Text messages the app sends to the team, through Brevo (brevo.com): for
 * now, a notice when a request comes in (see `src/lib/notify.ts`). Nothing is
 * sent without `BREVO_API_KEY`. Each message uses SMS credits bought in Brevo.
 */
const apiKey = (process.env.BREVO_API_KEY ?? "").trim();
export const isSmsConfigured = Boolean(apiKey);

/**
 * The name phones show as the sender: 11 letters or digits at most, no
 * accent, no space. `SMS_SENDER` changes it.
 */
const sender = (process.env.SMS_SENDER ?? "").trim() || "AlloSesame";

/**
 * A phone number with its country code: "06 12 34 56 78", "+33 6 12 34 56 78"
 * and "0033612345678" all give "+33612345678". A French number is assumed
 * when there is no country code. Empty when it is not a phone number.
 */
export function phoneNumber(value: string): string {
  let number = value.trim().replace(/[\s.\-()]/g, "");
  if (number.startsWith("00")) number = `+${number.slice(2)}`;
  if (/^0\d{9}$/.test(number)) number = `+33${number.slice(1)}`;
  return /^\+\d{8,15}$/.test(number) ? number : "";
}

/**
 * The plain SMS alphabet (GSM 03.38). One character outside it, a "ç" or an
 * "ô" in a name, makes the whole message take two to three times as many
 * SMS, each one paid.
 */
const smsAlphabet = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",
);
const lookalikes: Record<string, string> = {
  "œ": "oe", "Œ": "OE", "’": "'", "‘": "'", "“": '"', "”": '"', "«": '"', "»": '"',
  "–": "-", "—": "-", "…": "...", " ": " ", " ": " ",
};

/** Writes a text with the SMS alphabet only: "François" becomes "Francois", an emoji goes. */
export function plainSms(text: string): string {
  return [...text.normalize("NFC")]
    .map((char) => {
      if (smsAlphabet.has(char)) return char;
      if (lookalikes[char]) return lookalikes[char];
      const bare = char.normalize("NFD").replace(/[̀-ͯ]/g, "");
      return [...bare].every((c) => smsAlphabet.has(c)) ? bare : "";
    })
    .join("");
}

/**
 * Sends the same text message to each number (written as `phoneNumber`
 * gives it). Returns false, after logging why, when one of them was not sent.
 */
export async function sendSms(to: string[], body: string): Promise<boolean> {
  if (!isSmsConfigured || to.length === 0) return false;
  const content = plainSms(body);
  const sent = await Promise.all(to.map((number) => sendOne(number, content)));
  return sent.every(Boolean);
}

async function sendOne(to: string, content: string): Promise<boolean> {
  try {
    const response = await fetch("https://api.brevo.com/v3/transactionalSMS/send", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender,
        // Brevo wants the country code without the "+".
        recipient: to.replace(/^\+/, ""),
        content,
        // Never write "STOP" in a notice: Brevo would send it as advertising.
        type: "transactional",
        tag: "notice",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return true;
    // The body says what is wrong (no credits left, sender refused, bad key…), never the key itself.
    console.error("Brevo refused the text message:", response.status, (await response.text()).slice(0, 300));
  } catch (error) {
    console.error("Brevo could not be reached:", error instanceof Error ? error.message : error);
  }
  return false;
}
