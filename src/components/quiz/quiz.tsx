"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowLeft, ArrowRight, CircleCheck, Phone } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChoiceCard, Field, Input, Textarea } from "@/components/ui/form";
import { Card, Notice } from "@/components/ui/primitives";
import { t } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { submitLead } from "@/lib/actions/leads";
import { trackLeadConversion } from "@/lib/ads";
import {
  methodOptions,
  mobilityOptions,
  offerOptions,
  quizSteps,
  rhythmOptions,
  timeOptions,
  whoOptions,
  zoneOptions,
  type ContactMethod,
  type Fit,
  type Mobility,
  type OfferChoice,
  type QuizStep,
  type Rhythm,
  type TimePref,
  type Who,
  type Zone,
} from "@/lib/quiz";
import { telHref } from "@/lib/site";
import { campaignSource, track } from "@/lib/track";

type Step = QuizStep;

type Category = "compagnie" | "conciergerie";
/** A service the visitor can tick. Passed in by the page so the content files stay on the server. */
export type QuizService = { slug: string; name: string; categories: Category[] };

type Answers = {
  who: Who | null;
  offer: OfferChoice | null;
  activities: string[];
  activityOther: string;
  zone: Zone | null;
  mobility: Mobility | null;
  rhythm: Rhythm | null;
  timePrefs: TimePref[];
  name: string;
  phone: string;
  email: string;
  method: ContactMethod;
  beneficiaryName: string;
  beneficiaryAware: boolean | null;
  message: string;
  consent: boolean;
  website: string;
};

type FieldErrors = Partial<Record<"name" | "phone" | "email" | "consent", string>>;

/** False on the server and until React has taken over the page in the browser. */
const subscribeNoop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

const pick = <T extends string>(value: string | null, options: readonly T[]): T | null =>
  options.includes(value as T) ? (value as T) : null;

export function Quiz({
  q,
  services,
  errors,
  phone,
  homeHref,
  privacyHref,
}: {
  q: Dictionary["quiz"];
  services: QuizService[];
  errors: { generic: string; notConfigured: string };
  phone: string;
  homeHref: string;
  privacyHref: string;
}) {
  const params = useSearchParams();
  const [answers, setAnswers] = useState<Answers>(() => {
    // Links from the site say what the visitor was looking at: ?offre=, ?service=.
    const service = services.find((s) => s.slug === params.get("service"));
    const offer =
      pick(params.get("offre"), offerOptions) ??
      (service && !service.categories.includes("compagnie") ? "aide-a-domicile" : null);
    return {
      who: pick(params.get("who"), whoOptions),
      offer,
      activities: service ? [service.slug] : [],
      activityOther: "",
      zone: null,
      mobility: null,
      rhythm: pick(params.get("rhythm"), rhythmOptions),
      timePrefs: [],
      name: "",
      phone: "",
      email: "",
      method: "phone",
      beneficiaryName: "",
      beneficiaryAware: null,
      message: "",
      consent: false,
      website: "",
    };
  });
  const [index, setIndex] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState<Fit | null>(null);
  const [pending, startTransition] = useTransition();
  // Until the page is interactive a click would submit the form natively and
  // reload the quiz, so the buttons wait.
  const hydrated = useHydrated();

  const headingRef = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [index, done]);

  // A one-off visit has no rhythm to choose.
  const oneOff = answers.offer === "compagnie-ponctuelle";
  const steps = quizSteps.filter((s) => !(s === "rhythm" && oneOff));
  const step: Step = steps[index];

  // Audience measurement: each step is reported the first time it is shown.
  const reported = useRef(new Set<Step>());
  useEffect(() => {
    if (reported.current.has(step)) return;
    reported.current.add(step);
    track({ name: "quiz_step", step });
  }, [step]);
  const forOther = answers.who !== null && answers.who !== "self";
  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setStepError(null);
  };

  /** Changing the offer drops the ticked services that no longer belong to it. */
  function chooseOffer(offer: OfferChoice) {
    const keep = (category: Category) =>
      offer === "unsure" || (offer === "aide-a-domicile" ? category === "conciergerie" : category === "compagnie");
    setAnswers((a) => ({
      ...a,
      offer,
      activities: a.activities.filter((slug) => services.find((s) => s.slug === slug)?.categories.some(keep)),
    }));
    setStepError(null);
  }

  function toggleActivity(key: string) {
    set(
      "activities",
      answers.activities.includes(key) ? answers.activities.filter((k) => k !== key) : [...answers.activities, key],
    );
  }

  function toggleTime(key: TimePref) {
    if (key === "flexible") return set("timePrefs", answers.timePrefs.includes("flexible") ? [] : ["flexible"]);
    const rest = answers.timePrefs.filter((k) => k !== "flexible");
    set("timePrefs", rest.includes(key) ? rest.filter((k) => k !== key) : [...rest, key]);
  }

  function validateStep(): boolean {
    const missing =
      (step === "who" && !answers.who) ||
      (step === "offer" && !answers.offer) ||
      (step === "zone" && !answers.zone) ||
      (step === "mobility" && !answers.mobility) ||
      (step === "rhythm" && !answers.rhythm);
    if (missing) {
      setStepError(q.chooseOne);
      return false;
    }
    const empty =
      (step === "activities" && answers.activities.length === 0 && !answers.activityOther.trim()) ||
      (step === "time" && answers.timePrefs.length === 0);
    if (empty) {
      setStepError(q.chooseSome);
      return false;
    }
    return true;
  }

  function validateContact(): boolean {
    const e: FieldErrors = {};
    const email = answers.email.trim();
    if (answers.name.trim().length < 2) e.name = q.contact.errors.name;
    if (answers.phone.replace(/\D/g, "").length < 9) e.phone = q.contact.errors.phone;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = q.contact.errors.email;
    else if (!email && answers.method === "email") e.email = q.contact.errors.emailRequired;
    if (!answers.consent) e.consent = q.contact.errors.consent;
    setFieldErrors(e);
    const first = (["name", "phone", "email", "consent"] as const).find((k) => e[k]);
    if (first) document.getElementById(`quiz-${first}`)?.focus();
    return !first;
  }

  function next() {
    if (!validateStep()) return;
    setIndex((i) => Math.min(i + 1, steps.length - 1));
  }

  function back() {
    setStepError(null);
    setIndex((i) => Math.max(i - 1, 0));
  }

  function submit() {
    if (!validateContact()) return;
    setSubmitError(null);
    startTransition(async () => {
      const result = await submitLead({
        who: answers.who,
        offer: answers.offer,
        activities: answers.activities,
        activityOther: answers.activityOther,
        zone: answers.zone,
        mobility: answers.mobility,
        rhythm: oneOff ? "once" : answers.rhythm,
        timePrefs: answers.timePrefs,
        name: answers.name,
        phone: answers.phone,
        email: answers.email,
        method: answers.method,
        beneficiaryName: answers.beneficiaryName,
        beneficiaryAware: answers.beneficiaryAware,
        message: answers.message,
        consent: answers.consent,
        source: campaignSource(),
        website: answers.website,
      });
      if (result.ok) {
        // Google Ads learns from what is counted: a request from outside the
        // area served is not one to look for more of, and neither is a bot's.
        if (result.fit !== "waitlist" && !answers.website) trackLeadConversion();
        setDone(result.fit);
      } else setSubmitError(result.error === "not_configured" ? errors.notConfigured : errors.generic);
    });
  }

  if (done) {
    const firstName = answers.name.trim().split(/\s+/)[0];
    return (
      <Card className="p-7 text-center sm:p-10">
        <CircleCheck className="mx-auto size-14 text-success" aria-hidden />
        <h1 ref={headingRef} tabIndex={-1} className="mt-5 text-3xl font-semibold text-navy focus:outline-none">
          {t(q.done.title, { name: firstName })}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
          {q.done[done]}
        </p>
        <ButtonLink href={homeHref} variant="outline" className="mt-8">
          {q.done.home}
        </ButtonLink>
      </Card>
    );
  }

  const question: Record<Step, string> = {
    who: q.who.q,
    offer: forOther ? q.offer.qOther : q.offer.qSelf,
    activities: forOther ? q.activities.qOther : q.activities.qSelf,
    zone: forOther ? q.zone.qOther : q.zone.qSelf,
    mobility: forOther ? q.mobility.qOther : q.mobility.qSelf,
    rhythm: q.rhythm.q,
    time: q.time.q,
    contact: q.contact.q,
  };
  const hint: Partial<Record<Step, string>> = { activities: q.activities.hint, time: q.time.hint };

  // What can be ticked depends on the offer: its own services first, and
  // everything, in two groups, for people who are not sure yet.
  const wanted: Category[] =
    answers.offer === "aide-a-domicile"
      ? ["conciergerie"]
      : answers.offer === "unsure" || answers.offer === null
        ? ["compagnie", "conciergerie"]
        : ["compagnie"];
  const listed = new Set<string>();
  const serviceGroups = wanted.map((category) => {
    const items = services.filter((s) => s.categories.includes(category) && !listed.has(s.slug));
    for (const s of items) listed.add(s.slug);
    return { category, items };
  });
  // "Once" makes no sense for someone who asked for regular visits.
  const rhythmChoices = rhythmOptions.filter((key) => !(key === "once" && answers.offer === "compagnie-hebdomadaire"));
  const last = index === steps.length - 1;

  return (
    <div>
      <div className="mb-6">
        <p className="text-base font-semibold text-primary" aria-live="polite">
          {t(q.step, { n: index + 1, total: steps.length })}
        </p>
        <div
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={index + 1}
          className="mt-2 h-2 overflow-hidden rounded-full bg-accent"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${((index + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (last) submit();
          else next();
        }}
      >
        <fieldset>
          <legend className="contents">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-[1.7rem] font-semibold leading-tight text-navy focus:outline-none sm:text-[2rem]"
            >
              {question[step]}
            </h1>
          </legend>
          {hint[step] && <p className="mt-2 text-lg text-muted-foreground">{hint[step]}</p>}

          <div className="mt-6 space-y-3">
            {step === "who" &&
              whoOptions.map((key) => (
                <ChoiceCard
                  key={key}
                  type="radio"
                  name="who"
                  value={key}
                  checked={answers.who === key}
                  onChange={() => set("who", key)}
                  title={q.who.options[key]}
                />
              ))}

            {step === "offer" &&
              offerOptions.map((key) => (
                <ChoiceCard
                  key={key}
                  type="radio"
                  name="offer"
                  value={key}
                  checked={answers.offer === key}
                  onChange={() => chooseOffer(key)}
                  title={q.offer.options[key].title}
                  description={q.offer.options[key].text}
                />
              ))}

            {step === "activities" && (
              <>
                {serviceGroups.map((group) => (
                  <div key={group.category} role="group" aria-label={q.activities.groups[group.category]}>
                    {serviceGroups.length > 1 && (
                      <p className="mb-2 mt-5 text-base font-semibold text-navy first:mt-0">
                        {q.activities.groups[group.category]}
                      </p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {group.items.map((service) => (
                        <ChoiceCard
                          key={service.slug}
                          type="checkbox"
                          name="activities"
                          value={service.slug}
                          checked={answers.activities.includes(service.slug)}
                          onChange={() => toggleActivity(service.slug)}
                          title={service.name}
                        />
                      ))}
                    </div>
                  </div>
                ))}
                <Field label={q.activities.otherLabel} htmlFor="quiz-activity-other" className="pt-3">
                  <Input
                    id="quiz-activity-other"
                    value={answers.activityOther}
                    maxLength={300}
                    placeholder={q.activities.otherPlaceholder}
                    onChange={(e) => set("activityOther", e.target.value)}
                  />
                </Field>
              </>
            )}

            {step === "zone" &&
              zoneOptions.map((key) => (
                <ChoiceCard
                  key={key}
                  type="radio"
                  name="zone"
                  value={key}
                  checked={answers.zone === key}
                  onChange={() => set("zone", key)}
                  title={q.zone.options[key]}
                />
              ))}

            {step === "mobility" &&
              mobilityOptions.map((key) => (
                <ChoiceCard
                  key={key}
                  type="radio"
                  name="mobility"
                  value={key}
                  checked={answers.mobility === key}
                  onChange={() => set("mobility", key)}
                  title={q.mobility.options[key]}
                />
              ))}

            {step === "rhythm" &&
              rhythmChoices.map((key) => (
                <ChoiceCard
                  key={key}
                  type="radio"
                  name="rhythm"
                  value={key}
                  checked={answers.rhythm === key}
                  onChange={() => set("rhythm", key)}
                  title={q.rhythm.options[key]}
                />
              ))}

            {step === "time" &&
              timeOptions.map((key) => (
                <ChoiceCard
                  key={key}
                  type="checkbox"
                  name="time"
                  value={key}
                  checked={answers.timePrefs.includes(key)}
                  onChange={() => toggleTime(key)}
                  title={q.time.options[key]}
                />
              ))}

            {step === "contact" && (
              <div className="space-y-5">
                <Field label={q.contact.name} htmlFor="quiz-name" error={fieldErrors.name}>
                  <Input
                    id="quiz-name"
                    autoComplete="name"
                    value={answers.name}
                    aria-invalid={!!fieldErrors.name}
                    onChange={(e) => set("name", e.target.value)}
                  />
                </Field>
                <Field label={q.contact.phone} htmlFor="quiz-phone" error={fieldErrors.phone}>
                  <Input
                    id="quiz-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={answers.phone}
                    aria-invalid={!!fieldErrors.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </Field>
                <Field
                  label={q.contact.email}
                  htmlFor="quiz-email"
                  hint={q.contact.emailHint}
                  error={fieldErrors.email}
                >
                  <Input
                    id="quiz-email"
                    type="email"
                    autoComplete="email"
                    value={answers.email}
                    aria-invalid={!!fieldErrors.email}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </Field>

                <fieldset>
                  <legend className="mb-2 text-base font-semibold text-navy">{q.contact.method}</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {methodOptions.map((key) => (
                      <ChoiceCard
                        key={key}
                        type="radio"
                        name="method"
                        value={key}
                        checked={answers.method === key}
                        onChange={() => set("method", key)}
                        title={q.contact.methods[key]}
                      />
                    ))}
                  </div>
                </fieldset>

                {forOther && (
                  <>
                    <Field label={q.contact.beneficiaryName} htmlFor="quiz-beneficiary">
                      <Input
                        id="quiz-beneficiary"
                        value={answers.beneficiaryName}
                        maxLength={120}
                        onChange={(e) => set("beneficiaryName", e.target.value)}
                      />
                    </Field>
                    <fieldset>
                      <legend className="mb-2 text-base font-semibold text-navy">{q.contact.aware}</legend>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {([true, false] as const).map((value) => (
                          <ChoiceCard
                            key={String(value)}
                            type="radio"
                            name="aware"
                            value={String(value)}
                            checked={answers.beneficiaryAware === value}
                            onChange={() => set("beneficiaryAware", value)}
                            title={value ? q.contact.awareOptions.yes : q.contact.awareOptions.no}
                          />
                        ))}
                      </div>
                    </fieldset>
                  </>
                )}

                <Field label={q.contact.message} htmlFor="quiz-message" hint={q.contact.messageHint}>
                  <Textarea
                    id="quiz-message"
                    value={answers.message}
                    maxLength={2000}
                    onChange={(e) => set("message", e.target.value)}
                  />
                </Field>

                {/* Honeypot, hidden from people and assistive tech. */}
                <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
                  <label>
                    Website
                    <input
                      tabIndex={-1}
                      autoComplete="off"
                      value={answers.website}
                      onChange={(e) => set("website", e.target.value)}
                    />
                  </label>
                </div>

                <div>
                  <label className="flex cursor-pointer items-start gap-3 text-base text-navy">
                    <input
                      id="quiz-consent"
                      type="checkbox"
                      checked={answers.consent}
                      aria-invalid={!!fieldErrors.consent}
                      onChange={(e) => set("consent", e.target.checked)}
                      className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
                    />
                    <span>
                      {q.contact.consent}{" "}
                      <Link href={privacyHref} target="_blank" className="font-semibold text-primary underline">
                        {q.contact.privacyLink}
                      </Link>
                    </span>
                  </label>
                  {fieldErrors.consent && (
                    <p role="alert" className="mt-1.5 text-sm font-medium text-destructive">
                      {fieldErrors.consent}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </fieldset>

        {stepError && (
          <Notice tone="danger" role="alert" className="mt-5">
            {stepError}
          </Notice>
        )}
        {submitError && (
          <Notice tone="danger" role="alert" className="mt-5">
            {submitError}
          </Notice>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          {index > 0 ? (
            <Button type="button" variant="ghost" onClick={back} disabled={pending}>
              <ArrowLeft aria-hidden />
              {q.back}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" size="lg" disabled={pending || !hydrated}>
            {last ? (pending ? q.sending : q.submit) : q.next}
            {!last && <ArrowRight aria-hidden />}
          </Button>
        </div>
      </form>

      {phone && (
        <p className="mt-10 flex items-center justify-center gap-2 border-t border-border pt-6 text-base text-muted-foreground">
          <Phone className="size-4 shrink-0" aria-hidden />
          <a href={telHref(phone)} className="font-semibold text-navy underline-offset-4 hover:underline">
            {t(q.preferPhone, { phone })}
          </a>
        </p>
      )}
    </div>
  );
}
