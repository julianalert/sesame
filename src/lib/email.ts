import "server-only";
import { site, telHref } from "@/lib/site";

/**
 * E-mails the app sends itself, through Resend (resend.com). Today: the
 * sign-in link. Nothing is sent when `RESEND_API_KEY` is missing: sign-in then
 * falls back to the e-mail Supabase sends (see `requestMagicLink`).
 */
const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
export const isEmailConfigured = Boolean(apiKey);

/** "Sésame <connexion@allosesame.com>". The domain must be verified in Resend. */
const from = (process.env.EMAIL_FROM ?? "").trim() || `${site.name} <connexion@${site.domain}>`;

export type Email = { subject: string; html: string; text: string };

/** Sends one e-mail. Returns false, after logging why, when Resend refuses it. */
export async function sendEmail(to: string, email: Email): Promise<boolean> {
  if (!isEmailConfigured) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: email.subject,
        html: email.html,
        text: email.text,
        ...(site.email ? { reply_to: site.email } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return true;
    // The body says what is wrong (domain not verified, bad key…), never the key itself.
    console.error("Resend refused the e-mail:", response.status, (await response.text()).slice(0, 300));
  } catch (error) {
    console.error("Resend could not be reached:", error instanceof Error ? error.message : error);
  }
  return false;
}

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Colours of the site (`src/app/globals.css`), as e-mail clients need them: plain hex. */
const color = { page: "#f8f6f1", card: "#ffffff", navy: "#14233b", text: "#27364f", muted: "#5d6880", border: "#e4e2dc", primary: "#1f62e0" };
const font = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/**
 * The sign-in e-mail. `admin` is the one the team gets on the admin space.
 * Large type and one obvious button: many readers are over 65.
 */
export function loginEmail({ link, admin }: { link: string; admin: boolean }): Email {
  const subject = admin ? "Votre lien de connexion à l'espace admin Sésame" : "Votre lien de connexion Sésame";
  const intro = admin
    ? "Cliquez sur le bouton pour ouvrir l'espace admin Sésame."
    : "Cliquez sur le bouton pour ouvrir votre espace Sésame.";
  const button = admin ? "Ouvrir l'espace admin" : "Ouvrir mon espace";
  const validity = "Ce lien est valable une heure et ne sert qu'une fois.";
  const ignore = "Vous n'avez rien demandé ? Ignorez cet e-mail : personne ne peut se connecter sans ce lien.";
  const contact = site.phone ? `Une question ? Appelez-nous au ${site.phone}.` : "";
  const signature = `${site.name}, services à la personne à Troyes`;
  const href = escape(link);

  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${color.page};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${color.page};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding:0 4px 20px;font-family:${font};font-size:26px;font-weight:700;letter-spacing:-0.5px;color:${color.navy};">${escape(site.name)}</td></tr>
<tr><td style="background:${color.card};border:1px solid ${color.border};border-radius:12px;padding:32px 28px;font-family:${font};color:${color.text};">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${color.navy};">Votre lien de connexion</h1>
<p style="margin:0 0 8px;font-size:17px;line-height:1.6;">Bonjour,</p>
<p style="margin:0 0 28px;font-size:17px;line-height:1.6;">${escape(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:10px;background:${color.primary};">
<a href="${href}" style="display:inline-block;padding:15px 28px;font-family:${font};font-size:17px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${escape(button)}</a>
</td></tr></table>
<p style="margin:28px 0 0;font-size:15px;line-height:1.6;color:${color.muted};">${escape(validity)}<br>${escape(ignore)}</p>
<p style="margin:20px 0 0;padding-top:20px;border-top:1px solid ${color.border};font-size:13px;line-height:1.6;color:${color.muted};">Le bouton ne fonctionne pas ? Copiez cette adresse dans votre navigateur :<br><a href="${href}" style="color:${color.primary};word-break:break-all;">${href}</a></p>
</td></tr>
<tr><td style="padding:20px 4px 0;font-family:${font};font-size:13px;line-height:1.6;color:${color.muted};">${escape(signature)}${
    site.phone ? `<br>${escape("Une question ? Appelez-nous au ")}<a href="${escape(telHref(site.phone))}" style="color:${color.muted};">${escape(site.phone)}</a>.` : ""
  }</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = ["Bonjour,", "", admin ? "Voici votre lien de connexion à l'espace admin Sésame :" : "Voici votre lien de connexion à votre espace Sésame :", "", link, "", validity, ignore, "", ...(contact ? [contact] : []), signature].join("\n");

  return { subject, html, text };
}
