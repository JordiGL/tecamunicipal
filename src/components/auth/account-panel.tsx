"use client";

import { useState } from "react";
import {
  browserSupportsWebAuthn,
  startAuthentication,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import {
  Fingerprint,
  LogOut,
  Mail,
  ShieldAlert,
  Trash2,
  UserRound,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link, useRouter } from "@/config/routing";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { PasskeysBlock } from "@/components/auth/passkeys-block";
import { magicLinkRequestSchema, verifyEmailCodeSchema } from "@/lib/auth-schema";
import type { PasskeySummaryDto } from "@/server/auth/passkeys.service";
import type { AppRole } from "@/server/auth/permissions";

export interface PublicUserSummary {
  email: string;
  role: AppRole;
}

export function AccountPanel({
  currentUser,
  authStatus,
  googleEnabled = false,
  initialPasskeys = [],
}: {
  currentUser: PublicUserSummary | null;
  authStatus?: string | null;
  googleEnabled?: boolean;
  initialPasskeys?: PasskeySummaryDto[];
}) {
  const tOptions = useTranslations("options");
  const tAuth = useTranslations("options.auth");
  const tCommon = useTranslations("common");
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

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const supportsWebAuthn =
    typeof window === "undefined" ? true : browserSupportsWebAuthn();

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
      const options = (await optRes.json()) as PublicKeyCredentialRequestOptionsJSON;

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

  async function handleLogout() {
    setBusyAction(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        toast.error(tAuth("genericError"));
        return;
      }
      setLogoutOpen(false);
      toast.success(tAuth("signOutSuccess"));
      router.refresh();
    } finally {
      setBusyAction(false);
    }
  }

  async function handleDeleteAccount() {
    setBusyAction(true);
    try {
      const response = await fetch("/api/account", { method: "DELETE" });
      if (!response.ok) {
        toast.error(tAuth("genericError"));
        return;
      }
      setDeleteOpen(false);
      toast.success(tAuth("deleteSuccess"));
      router.refresh();
    } finally {
      setBusyAction(false);
    }
  }

  if (!currentUser) {
    return (
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Block className="space-y-4">
          <BlockHeader
            icon={<Mail />}
            title={tOptions("accountTitle")}
            description={tOptions("accountDescription")}
          />

          {authStatus === "invalid" && (
            <InnerBlock className="border-danger/30 bg-danger/10 text-sm text-danger">
              <p role="alert">{tAuth("invalidLink")}</p>
            </InnerBlock>
          )}
          {authStatus === "error" && (
            <InnerBlock className="border-danger/30 bg-danger/10 text-sm text-danger">
              <p role="alert">{tAuth("genericError")}</p>
            </InnerBlock>
          )}

          {sent ? (
            <InnerBlock className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {tAuth("sentTitle")}
                </h3>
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
            </InnerBlock>
          ) : (
            <InnerBlock>
              <form
                onSubmit={handleRequestCode}
                noValidate
                className="space-y-4"
              >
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
            </InnerBlock>
          )}

          {(supportsWebAuthn || googleEnabled) && (
            <InnerBlock className="space-y-3">
              <p className="text-xs font-bold uppercase text-muted-foreground">
                {tAuth("orOtherMethods")}
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                {googleEnabled && (
                  <Button variant="outline" asChild>
                    <a href={`/api/auth/google?locale=${locale}`}>
                      {tAuth("googleSignIn")}
                    </a>
                  </Button>
                )}
                {supportsWebAuthn && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={passkeySigningIn}
                    onClick={handlePasskeySignIn}
                  >
                    <Fingerprint className="size-4" aria-hidden />
                    <span>
                      {passkeySigningIn
                        ? tAuth("passkeySigningIn")
                        : tAuth("passkeySignIn")}
                    </span>
                  </Button>
                )}
              </div>
            </InnerBlock>
          )}
        </Block>

        <Block className="space-y-4">
          <BlockHeader
            icon={<UserRound />}
            title={tOptions("accountWhatTitle")}
            description={tOptions("accountWhatBody")}
          />
          <InnerBlock className="flex justify-end">
            <Button variant="outline" asChild>
              <Link href="/seguiment">{tOptions("accountAction")}</Link>
            </Button>
          </InnerBlock>
        </Block>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Block className="space-y-4">
            <BlockHeader
              icon={<UserRound />}
              title={tAuth("signedInTitle")}
              description={tAuth("signedInDescription")}
            />
            <InnerBlock className="space-y-3">
              <dl className="space-y-2 text-sm">
                <div>
                  <dt className="text-xs font-bold uppercase text-muted-foreground">
                    {tAuth("emailField")}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {currentUser.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase text-muted-foreground">
                    {tAuth("roleField")}
                  </dt>
                  <dd className="mt-0.5 text-foreground">
                    {currentUser.role === "admin"
                      ? tAuth("roleAdmin")
                      : tAuth("roleMember")}
                  </dd>
                </div>
              </dl>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button variant="outline" asChild>
                  <Link href="/seguiment">{tOptions("accountAction")}</Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLogoutOpen(true)}
                >
                  <LogOut className="size-4" aria-hidden />
                  <span>{tAuth("signOutButton")}</span>
                </Button>
              </div>
            </InnerBlock>
          </Block>

          <Block className="space-y-4">
            <BlockHeader
              icon={<ShieldAlert />}
              title={tAuth("dangerTitle")}
              description={tAuth("dangerDescription")}
            />
            <InnerBlock className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="size-4" aria-hidden />
                <span>{tAuth("deleteButton")}</span>
              </Button>
            </InnerBlock>
          </Block>
        </div>

        <PasskeysBlock initialPasskeys={initialPasskeys} />
      </div>

      <ConfirmDialog
        open={logoutOpen}
        icon={<LogOut className="size-5" />}
        title={tAuth("signOutDialogTitle")}
        description={tAuth("signOutDialogDescription")}
        cancelLabel={tCommon("cancel")}
        confirmLabel={tAuth("signOutConfirm")}
        confirmDisabled={busyAction}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
      />

      <ConfirmDialog
        open={deleteOpen}
        destructive
        icon={<Trash2 className="size-5" />}
        title={tAuth("deleteDialogTitle")}
        description={tAuth("deleteDialogDescription")}
        cancelLabel={tCommon("cancel")}
        confirmLabel={tAuth("deleteConfirm")}
        confirmDisabled={busyAction}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
      />
    </>
  );
}
