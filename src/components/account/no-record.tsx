import { Phone } from "lucide-react";
import { Button, ButtonLink, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { formatDate, t } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { signOut } from "@/lib/actions/auth";
import { routes, site, telHref } from "@/lib/site";

/** Phone and e-mail of the team, when they are filled in. */
function ContactButtons({ dict }: { dict: Dictionary }) {
  if (!site.phone && !site.email) return null;
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      {site.phone && (
        <a href={telHref(site.phone)} className={buttonClass({ variant: "outline" })}>
          <Phone aria-hidden />
          {t(dict.account.empty.call, { phone: site.phone })}
        </a>
      )}
      {site.email && (
        <a href={`mailto:${site.email}`} className={buttonClass({ variant: "outline" })}>
          {dict.account.empty.write}
        </a>
      )}
    </div>
  );
}

/** Shape returned by the `ladoalado_my_lead()` database function. */
export type PendingLead = { created_at: string; waitlist: boolean };

/**
 * Shown to someone who signed in and has no client record. Two different
 * people land here: one who already sent a request and is waiting for us, and
 * one who never did, or did with another e-mail.
 */
export function NoRecord({ email, lead, dict }: { email: string; lead: PendingLead | null; dict: Dictionary }) {
  const e = dict.account.empty;

  if (lead) {
    return (
      <Card className="p-7 sm:p-9">
        <h2 className="text-2xl font-semibold text-navy">{t(e.pending.title, { date: formatDate(lead.created_at) })}</h2>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {lead.waitlist ? e.pending.waitlist : e.pending.text}
        </p>
        {(site.phone || site.email) && (
          <p className="mt-7 text-lg font-semibold text-navy">{e.pending.question}</p>
        )}
        <ContactButtons dict={dict} />
      </Card>
    );
  }

  return (
    <Card className="p-7 sm:p-9">
      <h2 className="text-2xl font-semibold text-navy">{e.none.title}</h2>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">{t(e.none.text, { email })}</p>
      <div className="mt-7 grid gap-5 md:grid-cols-2">
        <section className="rounded-lg border border-border p-5 sm:p-6">
          <h3 className="text-xl font-semibold text-navy">{e.none.newTitle}</h3>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">{e.none.newText}</p>
          <ButtonLink href={routes.start} className="mt-5">
            {dict.nav.cta}
          </ButtonLink>
        </section>
        <section className="rounded-lg border border-border p-5 sm:p-6">
          <h3 className="text-xl font-semibold text-navy">{e.none.knownTitle}</h3>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">{t(e.none.knownText, { email })}</p>
          <div className="flex flex-wrap items-end gap-3">
            <form action={signOut} className="mt-5">
              <input type="hidden" name="to" value="login" />
              <Button type="submit" variant="outline">
                {e.none.otherEmail}
              </Button>
            </form>
            <ContactButtons dict={dict} />
          </div>
        </section>
      </div>
    </Card>
  );
}
