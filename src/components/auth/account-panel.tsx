"use client";

import { useState } from "react";
import { LogOut, Mail, ShieldAlert, Trash2, UserRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link, useRouter } from "@/config/routing";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { magicLinkRequestSchema } from "@/lib/auth-schema";
import type { AppRole } from "@/server/auth/permissions";

export interface PublicUserSummary {
  email: string;
  role: AppRole;
}

export function AccountPanel({
  currentUser,
  authStatus,
}: {
  currentUser: PublicUserSummary | null;
  authStatus?: string | null;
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

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  async function handleRequestMagicLink(event: React.FormEvent<HTMLFormElement>) {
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
      const data = (await response.json()) as { sent: boolean; devMagicUrl?: string };
      setSent(true);
      setDevMagicUrl(data.devMagicUrl ?? null);
    } catch {
      toast.error(tAuth("genericError"));
    } finally {
      setSubmitting(false);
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
            <InnerBlock className="space-y-3">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {tAuth("sentTitle")}
                </h3>
                <p className="max-w-prose text-sm text-muted-foreground">
                  {tAuth("sentDescription")}
                </p>
              </div>
              {devMagicUrl && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-xs text-muted-foreground">
                    {tAuth("devLinkLabel")}
                  </p>
                  <div className="flex justify-end">
                    <Button asChild>
                      <a href={devMagicUrl}>{tAuth("devLinkButton")}</a>
                    </Button>
                  </div>
                </div>
              )}
            </InnerBlock>
          ) : (
            <InnerBlock>
              <form
                onSubmit={handleRequestMagicLink}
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
