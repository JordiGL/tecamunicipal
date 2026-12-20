"use client";

import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import type { RemovalStatusValue } from "@/lib/admin-schema";
import { formatMunicipalDate } from "@/lib/format-date";
import type { AdminRemovalDto } from "@/server/admin/admin.service";

const STATUS_BADGE: Record<
  RemovalStatusValue,
  { tone: "warning" | "success" | "neutral"; key: "statusPending" | "statusResolved" | "statusRejected" }
> = {
  PENDING: { tone: "warning", key: "statusPending" },
  RESOLVED: { tone: "success", key: "statusResolved" },
  REJECTED: { tone: "neutral", key: "statusRejected" },
};

export function AdminRemovalsPanel({
  initialRemovals,
}: {
  initialRemovals: AdminRemovalDto[];
}) {
  const t = useTranslations("admin.removals");
  const locale = useLocale();
  const [removals, setRemovals] = useState(initialRemovals);
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingCount = removals.filter((item) => item.status === "PENDING").length;

  async function handleStatus(id: string, status: RemovalStatusValue) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/admin/removal-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        toast.error(t("errorToast"));
        return;
      }
      const data = (await response.json()) as { request: AdminRemovalDto };
      setRemovals((prev) =>
        prev.map((item) => (item.id === id ? data.request : item)),
      );
      toast.success(t("updatedToast"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Block className="space-y-4">
      <div className="flex items-start gap-3">
        <BlockHeader
          icon={<ShieldAlert />}
          title={t("blockTitle")}
          description={t("blockDescription")}
        />
        <Badge tone="primary" className="mt-0.5 tabular-nums">
          {pendingCount}
        </Badge>
      </div>

      {removals.length === 0 ? (
        <InnerBlock className="py-8 text-center">
          <h3 className="font-semibold text-foreground">{t("emptyTitle")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("emptyDescription")}
          </p>
        </InnerBlock>
      ) : (
        <div className="space-y-3">
          {removals.map((req) => {
            const badge = STATUS_BADGE[req.status];
            return (
              <InnerBlock key={req.id} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={badge.tone}>{t(badge.key)}</Badge>
                    {req.expedient && (
                      <Badge tone="neutral" className="font-mono tabular-nums">
                        {req.expedient}
                      </Badge>
                    )}
                  </div>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {formatMunicipalDate(req.createdAt, locale)}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="break-all font-mono text-xs text-foreground">
                    {req.reference}
                  </p>
                  <p className="max-w-prose text-sm text-muted-foreground">
                    {req.reason}
                  </p>
                  {req.email && (
                    <p className="text-xs text-muted-foreground">{req.email}</p>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  {req.status === "PENDING" ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === req.id}
                        onClick={() => handleStatus(req.id, "REJECTED")}
                      >
                        {t("actionReject")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === req.id}
                        onClick={() => handleStatus(req.id, "RESOLVED")}
                      >
                        {t("actionResolve")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === req.id}
                      onClick={() => handleStatus(req.id, "PENDING")}
                    >
                      {t("actionReopen")}
                    </Button>
                  )}
                </div>
              </InnerBlock>
            );
          })}
        </div>
      )}
    </Block>
  );
}
