"use client";

import { useState } from "react";
import {
  browserSupportsWebAuthn,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
} from "@simplewebauthn/browser";
import { Fingerprint, Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useModalTarget } from "@/hooks/useModalTarget";
import { formatMunicipalDate } from "@/lib/format-date";
import type { PasskeySummaryDto } from "@/server/auth/passkeys.service";

export function PasskeysBlock({
  initialPasskeys,
}: {
  initialPasskeys: PasskeySummaryDto[];
}) {
  const tAuth = useTranslations("options.auth");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  const [passkeys, setPasskeys] = useState<PasskeySummaryDto[]>(initialPasskeys);
  const [deviceName, setDeviceName] = useState("");
  const [registering, setRegistering] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const removeModal = useModalTarget<PasskeySummaryDto>();

  const supported =
    typeof window === "undefined" ? true : browserSupportsWebAuthn();

  async function handleAddPasskey(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (registering || !supported) return;

    setRegistering(true);
    try {
      const optRes = await fetch("/api/auth/passkeys/register/options", {
        method: "POST",
      });
      if (!optRes.ok) throw new Error("OPTIONS_FAILED");
      const options = (await optRes.json()) as PublicKeyCredentialCreationOptionsJSON;

      const attestation = await startRegistration({ optionsJSON: options });

      const verifyRes = await fetch("/api/auth/passkeys/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge: options.challenge,
          response: attestation,
          deviceName: deviceName.trim() || undefined,
        }),
      });
      if (!verifyRes.ok) throw new Error("VERIFY_FAILED");

      const data = (await verifyRes.json()) as { passkey: PasskeySummaryDto };
      setPasskeys((prev) => [data.passkey, ...prev]);
      setDeviceName("");
      toast.success(tAuth("passkeysAddedToast"));
    } catch {
      toast.error(tAuth("passkeysAddError"));
    } finally {
      setRegistering(false);
    }
  }

  async function handleRemovePasskey(passkey: PasskeySummaryDto) {
    setRemovingId(passkey.id);
    try {
      const response = await fetch(`/api/auth/passkeys/${passkey.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        toast.error(tAuth("genericError"));
        return;
      }
      setPasskeys((prev) => prev.filter((item) => item.id !== passkey.id));
      removeModal.close();
      toast.success(tAuth("passkeysRemovedToast"));
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <>
      <Block className="space-y-4">
        <BlockHeader
          icon={<Fingerprint />}
          title={tAuth("passkeysTitle")}
          description={tAuth("passkeysDescription")}
        />

        {supported ? (
          <InnerBlock>
            <form onSubmit={handleAddPasskey} className="space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="passkey-device-name"
                  className="block text-xs font-bold uppercase text-muted-foreground"
                >
                  {tAuth("passkeysDeviceLabel")}
                </label>
                <Input
                  id="passkey-device-name"
                  value={deviceName}
                  onChange={(event) => setDeviceName(event.target.value)}
                  placeholder={tAuth("passkeysDevicePlaceholder")}
                  maxLength={80}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={registering}>
                  <Plus className="size-4" aria-hidden />
                  <span>
                    {registering
                      ? tAuth("passkeysAdding")
                      : tAuth("passkeysAddButton")}
                  </span>
                </Button>
              </div>
            </form>
          </InnerBlock>
        ) : (
          <InnerBlock>
            <p className="text-sm text-muted-foreground">
              {tAuth("passkeysUnsupported")}
            </p>
          </InnerBlock>
        )}

        {passkeys.length === 0 ? (
          <InnerBlock>
            <p className="text-sm text-muted-foreground">
              {tAuth("passkeysEmpty")}
            </p>
          </InnerBlock>
        ) : (
          <div className="space-y-2.5">
            {passkeys.map((item) => (
              <InnerBlock
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.deviceName}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-muted-foreground">
                    {formatMunicipalDate(item.createdAt, locale)}
                  </p>
                </div>
                <div className="ml-auto flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={removingId === item.id}
                    onClick={() => removeModal.show(item)}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    <span>{tAuth("passkeysRemoveButton")}</span>
                  </Button>
                </div>
              </InnerBlock>
            ))}
          </div>
        )}
      </Block>

      <ConfirmDialog
        open={removeModal.isOpen}
        destructive
        icon={<Trash2 className="size-5" />}
        title={tAuth("passkeysRemoveTitle", {
          name: removeModal.target?.deviceName ?? "",
        })}
        description={tAuth("passkeysRemoveDescription")}
        cancelLabel={tCommon("cancel")}
        confirmLabel={tAuth("passkeysRemoveConfirm")}
        confirmDisabled={removingId !== null}
        onCancel={removeModal.close}
        onConfirm={() => {
          if (removeModal.target) {
            void handleRemovePasskey(removeModal.target);
          }
        }}
      />
    </>
  );
}
