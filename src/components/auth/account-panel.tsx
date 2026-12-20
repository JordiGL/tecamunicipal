"use client";

import { useState } from "react";
import { LogOut, ShieldAlert, Trash2, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link, useRouter } from "@/config/routing";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PasskeysBlock } from "@/components/auth/passkeys-block";
import type { PasskeySummaryDto } from "@/server/auth/passkeys.service";
import type { AppRole } from "@/server/auth/permissions";

export interface PublicUserSummary {
  email: string;
  role: AppRole;
}

export function AccountPanel({
  currentUser,
  initialPasskeys = [],
}: {
  currentUser: PublicUserSummary;
  initialPasskeys?: PasskeySummaryDto[];
}) {
  const tOptions = useTranslations("options");
  const tAuth = useTranslations("options.auth");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  async function handleLogout() {
    setBusyAction(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        toast.error(tAuth("genericError"));
        return;
      }
      toast.success(tAuth("signOutSuccess"));
      // Reemplaza la entrada del diálogo antes de desmontar para que useCloseOnBack no revierta la navegación.
      router.replace("/");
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
      toast.success(tAuth("deleteSuccess"));
      router.replace("/login");
      router.refresh();
    } finally {
      setBusyAction(false);
    }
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
