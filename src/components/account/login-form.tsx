"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/primitives";
import { t } from "@/i18n/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { requestMagicLink, type MagicLinkState } from "@/lib/actions/auth";

export function LoginForm({
  auth,
  errors,
}: {
  auth: Dictionary["auth"];
  errors: { generic: string; notConfigured: string };
}) {
  const linkFailed = useSearchParams().get("error") === "link";
  const [state, action, pending] = useActionState<MagicLinkState, FormData>(requestMagicLink, {
    status: "idle",
  });

  if (state.status === "sent") {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto size-12 text-success" aria-hidden />
        <p role="status" className="mt-4 text-lg leading-relaxed text-navy">
          {t(auth.sent, { email: state.email ?? "" })}
        </p>
      </div>
    );
  }

  const error =
    state.status === "invalid"
      ? auth.invalid
      : state.status === "not_configured"
        ? errors.notConfigured
        : state.status === "limit"
          ? auth.limit
          : state.status === "error"
            ? errors.generic
            : null;

  return (
    <form action={action} noValidate className="space-y-5">
      {linkFailed && state.status === "idle" && <Notice tone="warning">{auth.linkError}</Notice>}
      <Field label={auth.email} htmlFor="login-email" error={error}>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email}
          aria-invalid={!!error}
          required
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? auth.sending : auth.submit}
      </Button>
    </form>
  );
}
