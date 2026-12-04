import "server-only";
import { site, telHref } from "@/lib/site";

/**
 * E-mails the app sends itself, through Resend (resend.com): the sign-in link,
 * and a notice to the administrators when a request comes in. Nothing is sent
 * when `RESEND_API_KEY` is missing: sign-in then falls back to the e-mail
 * Supabase sends (see `requestMagicLink`), and there is no notice.
 */
const apiKey = (process.env.RESEND_API_KEY ?? "").trim();
export const isEmailConfigured = Boolean(apiKey);

/** The name mailboxes show as the sender. */
const senderName = "Allo Sésame";

/**
 * "Allo Sésame <connexion@allosesame.com>". `EMAIL_FROM` changes the address
 * (its domain must be verified in Resend) and, written as "Name <address>",
 * the name too. An address alone keeps the name above: without one, mailboxes
 * show what comes before the @.
 */
export function sender(value = process.env.EMAIL_FROM) {
  const given = (value ?? "").trim();
  if (!given) return `${senderName} <connexion@${site.domain}>`;
  return given.includes("<") ? given : `${senderName} <${given}>`;
}
const from = sender();

export type Email = { subject: string; html: string; text: string };

/**
 * Sends one e-mail, to one person or to several (who then see each other's
 * address: only for the team). Returns false, after logging why, when Resend
 * refuses it. `replyTo`: who an answer goes to, instead of the contact address.
 */
export async function sendEmail(to: string | string[], email: Email, replyTo?: string | null): Promise<boolean> {
  const recipients = (Array.isArray(to) ? to : [to]).slice(0, 50);
  if (!isEmailConfigured || recipients.length === 0) return false;
  const answerTo = replyTo || site.email;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: recipients,
        subject: email.subject,
        html: email.html,
        text: email.text,
        ...(answerTo ? { reply_to: answerTo } : {}),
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

/** The page around every e-mail: the name, a white card, a line underneath. `card` and `footer` are HTML. */
function page(title: string, card: string, footer: string) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
</head>
<body style="margin:0;padding:0;background:${color.page};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${color.page};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding:0 4px 20px;font-family:${font};font-size:26px;font-weight:700;letter-spacing:-0.5px;color:${color.navy};">${escape(site.name)}</td></tr>
<tr><td style="background:${color.card};border:1px solid ${color.border};border-radius:12px;padding:32px 28px;font-family:${font};color:${color.text};">
${card}
</td></tr>
<tr><td style="padding:20px 4px 0;font-family:${font};font-size:13px;line-height:1.6;color:${color.muted};">${footer}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function buttonHtml(link: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:10px;background:${color.primary};">
<a href="${escape(link)}" style="display:inline-block;padding:15px 28px;font-family:${font};font-size:17px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${escape(label)}</a>
</td></tr></table>`;
}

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

  const html = page(
    subject,
    `<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${color.navy};">Votre lien de connexion</h1>
<p style="margin:0 0 8px;font-size:17px;line-height:1.6;">Bonjour,</p>
<p style="margin:0 0 28px;font-size:17px;line-height:1.6;">${escape(intro)}</p>
${buttonHtml(link, button)}
<p style="margin:28px 0 0;font-size:15px;line-height:1.6;color:${color.muted};">${escape(validity)}<br>${escape(ignore)}</p>
<p style="margin:20px 0 0;padding-top:20px;border-top:1px solid ${color.border};font-size:13px;line-height:1.6;color:${color.muted};">Le bouton ne fonctionne pas ? Copiez cette adresse dans votre navigateur :<br><a href="${href}" style="color:${color.primary};word-break:break-all;">${href}</a></p>`,
    `${escape(signature)}${
      site.phone ? `<br>Une question ? Appelez-nous au <a href="${escape(telHref(site.phone))}" style="color:${color.muted};">${escape(site.phone)}</a>.` : ""
    }`,
  );

  const text = ["Bonjour,", "", admin ? "Voici votre lien de connexion à l'espace admin Sésame :" : "Voici votre lien de connexion à votre espace Sésame :", "", link, "", validity, ignore, "", ...(contact ? [contact] : []), signature].join("\n");

  return { subject, html, text };
}

/** What the notice of a new request says. Every value is already worded for a reader. */
export type LeadNotice = {
  /** Address of the request in the admin space. */
  link: string;
  name: string;
  phone: string;
  email: string | null;
  /** "Dans la zone", "Hors zone", "À évaluer". */
  fit: string;
  outOfArea: boolean;
  /** Label and value, in the order to show them. Empty values are left out. */
  lines: Array<[label: string, value: string | null | undefined]>;
  message: string | null;
};

/** Tells the administrators that someone filled in the contact form. */
export function newLeadEmail(lead: LeadNotice): Email {
  const subject = `Nouvelle demande : ${lead.name}${lead.outOfArea ? " (hors zone)" : ""}`;
  const lines = lead.lines.filter((line): line is [string, string] => Boolean(line[1]));
  const cell = `padding:7px 0;font-size:15px;line-height:1.5;vertical-align:top;border-top:1px solid ${color.border};`;

  const html = page(
    subject,
    `<p style="margin:0 0 6px;font-size:13px;font-weight:600;letter-spacing:0.4px;text-transform:uppercase;color:${color.muted};">Nouvelle demande · ${escape(lead.fit)}</p>
<h1 style="margin:0 0 6px;font-size:22px;line-height:1.3;color:${color.navy};">${escape(lead.name)}</h1>
<p style="margin:0 0 24px;font-size:17px;line-height:1.6;"><a href="${escape(telHref(lead.phone))}" style="color:${color.primary};font-weight:600;text-decoration:none;">${escape(lead.phone)}</a>${
      lead.email ? ` · <a href="mailto:${escape(lead.email)}" style="color:${color.primary};text-decoration:none;">${escape(lead.email)}</a>` : ""
    }</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
${lines
  .map(
    ([label, value]) =>
      `<tr><td style="${cell}width:38%;padding-right:12px;color:${color.muted};">${escape(label)}</td><td style="${cell}color:${color.text};">${escape(value)}</td></tr>`,
  )
  .join("\n")}
</table>
${lead.message ? `<p style="margin:0 0 24px;padding:14px 16px;border-radius:8px;background:${color.page};font-size:15px;line-height:1.6;white-space:pre-wrap;">${escape(lead.message)}</p>` : ""}
${buttonHtml(lead.link, "Ouvrir la demande")}`,
    `Vous recevez cet e-mail parce que vous êtes administrateur de l'espace admin ${escape(site.name)}.${
      lead.email ? "<br>Répondre à cet e-mail écrit directement à la personne." : ""
    }`,
  );

  const text = [
    `Nouvelle demande (${lead.fit}) : ${lead.name}`,
    [lead.phone, lead.email].filter(Boolean).join(" · "),
    "",
    ...lines.map(([label, value]) => `${label} : ${value}`),
    ...(lead.message ? ["", lead.message] : []),
    "",
    `Ouvrir la demande : ${lead.link}`,
  ].join("\n");

  return { subject, html, text };
}
