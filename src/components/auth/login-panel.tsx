"use client";

import { useState } from "react";
import {
  browserSupportsWebAuthn,
  startAuthentication,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import {
  ArrowRight,
  Bell,
  Fingerprint,
  Globe,
  KeyRound,
  Landmark,
  Rss,
  ShieldCheck,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { useRouter } from "@/config/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { magicLinkRequestSchema, verifyEmailCodeSchema } from "@/lib/auth-schema";

export function LoginPanel({
  authStatus,
  googleEnabled = false,
}: {
  authStatus?: string | null;
  googleEnabled?: boolean;
}) {
  const tLogin = useTranslations("login");
  const tAuth = useTranslations("options.auth");
  const locale = useLocale();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [devMagicUrl, setDevMagicUrl] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [passkeySigningIn, setPasskeySigningIn] = useState(false);

  const supportsWebAuthn =
    typeof window === "undefined" ? true : browserSupportsWebAuthn();
  const rssHref = `/api/rss?locale=${locale}`;

  async function handleRequestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const parsed = magicLinkRequestSchema.safeParse({ email, locale });
    if (!parsed.success) {
      setEmailError(tAuth("emailError"));
      return;
    }

    setEmailError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response.ok) {
        toast.error(tAuth("genericError"));
        return;
      }
      const data = (await response.json()) as {
        sent: boolean;
        devMagicUrl?: string;
        devCode?: string;
      };
      setSent(true);
      setDevMagicUrl(data.devMagicUrl ?? null);
      setDevCode(data.devCode ?? null);
    } catch {
      toast.error(tAuth("genericError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (verifyingCode) return;

    const parsed = verifyEmailCodeSchema.safeParse({ email, code, locale });
    if (!parsed.success) {
      setCodeError(tAuth("codeError"));
      return;
    }

    setCodeError(null);
    setVerifyingCode(true);
    try {
      const response = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response.ok) {
        setCodeError(tAuth("codeInvalid"));
        return;
      }
      router.push("/seguiment");
      router.refresh();
    } catch {
      toast.error(tAuth("genericError"));
    } finally {
      setVerifyingCode(false);
    }
  }

  async function handlePasskeySignIn() {
    if (passkeySigningIn || !supportsWebAuthn) return;
    setPasskeySigningIn(true);
    try {
      const trimmedEmail = email.trim();
      const optRes = await fetch("/api/auth/passkeys/login/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          trimmedEmail && trimmedEmail.includes("@")
            ? { email: trimmedEmail }
            : {},
        ),
      });
      if (!optRes.ok) throw new Error("OPTIONS_FAILED");
      const options =
        (await optRes.json()) as PublicKeyCredentialRequestOptionsJSON;

      const assertion = await startAuthentication({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkeys/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge: options.challenge,
          response: assertion,
        }),
      });
      if (!verifyRes.ok) throw new Error("VERIFY_FAILED");

      router.push("/seguiment");
      router.refresh();
    } catch {
      toast.error(tAuth("passkeySignInError"));
    } finally {
      setPasskeySigningIn(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 items-center py-2 lg:py-6">
      <section className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* Mitad izquierda: acceso rápido + código por correo */}
        <div className="space-y-5 p-6">
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="flex shrink-0 items-center justify-center rounded-lg bg-primary/10 p-2 text-primary"
            >
              <Landmark className="size-[18px]" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <h1 className="font-heading text-lg font-bold tracking-tight text-foreground">
                {tLogin("cardTitle")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {tLogin("cardSubtitle")}
              </p>
            </div>
          </div>

          {authStatus === "invalid" && (
            <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
              <p role="alert">{tAuth("invalidLink")}</p>
            </div>
          )}
          {authStatus === "error" && (
            <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
              <p role="alert">{tAuth("genericError")}</p>
            </div>
          )}

          {sent ? (
            <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  {tAuth("sentTitle")}
                </h2>
                <p className="max-w-prose text-sm text-muted-foreground">
                  {tAuth("sentDescription", { email })}
                </p>
              </div>

              <form onSubmit={handleVerifyCode} noValidate className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="otp-code"
                    className="block text-xs font-bold uppercase text-muted-foreground"
                  >
                    {tAuth("codeLabel")}
                  </label>
                  <Input
                    id="otp-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder={tAuth("codePlaceholder")}
                    aria-invalid={Boolean(codeError)}
                    className="w-40 text-center font-mono tracking-widest tabular-nums"
                  />
                  {codeError && (
                    <p role="alert" className="text-xs text-danger">
                      {codeError}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSent(false);
                      setCode("");
                      setCodeError(null);
                    }}
                  >
                    {tAuth("changeEmail")}
                  </Button>
                  <Button type="submit" disabled={verifyingCode}>
                    {verifyingCode ? tAuth("verifyingCode") : tAuth("verifyCode")}
                  </Button>
                </div>
              </form>

              {devCode && devMagicUrl && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="font-mono text-xs text-muted-foreground">
                    {tAuth("devLinkLabel", { code: devCode })}
                  </p>
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" asChild>
                      <a href={devMagicUrl}>{tAuth("devLinkButton")}</a>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {(googleEnabled || supportsWebAuthn) && (
                <div className="space-y-2">
                  {googleEnabled && (
                    <a
                      href={`/api/auth/google?locale=${locale}`}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex items-center gap-2.5">
                        <Globe className="size-4 shrink-0 text-primary" aria-hidden />
                        <span>{tAuth("googleSignIn")}</span>
                      </span>
                      <ArrowRight
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                    </a>
                  )}
                  {supportsWebAuthn && (
                    <button
                      type="button"
                      disabled={passkeySigningIn}
                      onClick={handlePasskeySignIn}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-left text-sm font-medium text-foreground transition-colors duration-150 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      <span className="flex items-center gap-2.5">
                        <Fingerprint
                          className="size-4 shrink-0 text-primary"
                          aria-hidden
                        />
                        <span>
                          {passkeySigningIn
                            ? tAuth("passkeySigningIn")
                            : tAuth("passkeySignIn")}
                        </span>
                      </span>
                      <ArrowRight
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                    </button>
                  )}
                </div>
              )}

              {(googleEnabled || supportsWebAuthn) && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" aria-hidden />
                  <span>{tLogin("dividerEmail")}</span>
                  <span className="h-px flex-1 bg-border" aria-hidden />
                </div>
              )}

              <form onSubmit={handleRequestCode} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="magic-email"
                    className="block text-xs font-bold uppercase text-muted-foreground"
                  >
                    {tAuth("emailLabel")}
                  </label>
                  <Input
                    id="magic-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={tAuth("emailPlaceholder")}
                    aria-invalid={Boolean(emailError)}
                  />
                  {emailError && (
                    <p role="alert" className="text-xs text-danger">
                      {emailError}
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? tAuth("sending") : tAuth("sendLink")}
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Mitad derecha: beneficios y alternativa RSS */}
        <div className="flex flex-col justify-between gap-6 border-t border-border bg-muted/30 p-6 lg:border-l lg:border-t-0">
          <div className="space-y-4">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              {tLogin("whyTitle")}
            </h2>

            <ul className="space-y-3.5 text-sm">
              <li className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex shrink-0 items-center justify-center rounded-lg bg-primary/10 p-1.5 text-primary"
                >
                  <Bell className="size-4" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">
                    {tLogin("perkAlertsTitle")}
                  </p>
                  <p className="text-muted-foreground">
                    {tLogin("perkAlertsBody")}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex shrink-0 items-center justify-center rounded-lg bg-primary/10 p-1.5 text-primary"
                >
                  <KeyRound className="size-4" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">
                    {tLogin("perkPasswordlessTitle")}
                  </p>
                  <p className="text-muted-foreground">
                    {tLogin("perkPasswordlessBody")}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex shrink-0 items-center justify-center rounded-lg bg-primary/10 p-1.5 text-primary"
                >
                  <ShieldCheck className="size-4" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">
                    {tLogin("perkPrivacyTitle")}
                  </p>
                  <p className="text-muted-foreground">
                    {tLogin("perkPrivacyBody")}
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <span className="text-xs text-muted-foreground">
              {tLogin("rssPrompt")}
            </span>
            <Button variant="outline" size="sm" asChild>
              <a href={rssHref} target="_blank" rel="noopener noreferrer">
                <Rss className="size-3.5" aria-hidden />
                <span>{tLogin("rssButton")}</span>
              </a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
