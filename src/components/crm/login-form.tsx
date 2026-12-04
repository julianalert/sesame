"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { requestMagicLink, type MagicLinkState } from "@/lib/actions/auth";

/** Sign-in of the admin space: an e-mail, then a link. Same accounts as the client space. */
export function CrmLoginForm() {
  const linkFailed = useSearchParams().get("error") === "link";
  const [state, action, pending] = useActionState<MagicLinkState, FormData>(requestMagicLink, { status: "idle" });
  if (state.status === "sent") {
    return (
      <div className="ok" role="status">
        <b>Lien envoyé à {state.email}.</b>
        <br />
        Ouvrez l&apos;e-mail et cliquez sur le lien pour entrer. Regardez dans les courriers indésirables si vous ne le voyez pas.
      </div>
    );
  }
  const error =
    state.status === "invalid"
      ? "Cette adresse e-mail n'est pas valide."
      : state.status === "not_configured"
        ? "La connexion n'est pas configurée sur cet environnement (variables Supabase manquantes)."
        : state.status === "limit"
          ? "Trop de liens ont été demandés. Réessayez dans une heure."
          : state.status === "error"
            ? "Envoi impossible pour le moment. Réessayez dans un instant."
            : linkFailed
              ? "Ce lien n'est plus valable. Demandez-en un nouveau."
              : null;
  return (
    <form action={action}>
      <input type="hidden" name="next" value="/" />
      <label className="lbl" htmlFor="email">
        Adresse e-mail
      </label>
      <input id="email" name="email" type="email" className="in" placeholder="prenom@exemple.fr" defaultValue={state.email ?? ""} required autoFocus autoComplete="email" />
      {error ? (
        <p className="err" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn primary" disabled={pending}>
        {pending ? "Envoi…" : "Recevoir un lien de connexion"}
      </button>
    </form>
  );
}
