"use client";

import { useState } from "react";
import { Bell, Check, CheckCheck, ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link, useRouter } from "@/config/routing";
import { Badge } from "@/components/ui/badge";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { formatMunicipalDate } from "@/lib/format-date";
import type { NotificationsListDto } from "@/server/notifications/notifications.service";

export function AlertsInbox({
  initialData,
  initialFilter,
}: {
  initialData: NotificationsListDto;
  initialFilter: "all" | "unread";
}) {
  const t = useTranslations("alerts");
  const tDocs = useTranslations("documents");
  const locale = useLocale();
  const router = useRouter();

  const [items, setItems] = useState(initialData.items);
  const [unreadCount, setUnreadCount] = useState(initialData.unreadCount);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);

  function changeFilter(next: "all" | "unread") {
    router.replace(next === "unread" ? "/avisos?filter=unread" : "/avisos");
  }

  async function handleMarkRead(id: string) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
      });
      if (!response.ok) throw new Error("MARK_FAILED");
      setItems((prev) =>
        initialFilter === "unread"
          ? prev.filter((item) => item.id !== id)
          : prev.map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      router.refresh();
    } catch {
      toast.error(t("markErrorToast"));
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    setBusyAll(true);
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      });
      if (!response.ok) throw new Error("MARK_ALL_FAILED");
      setItems((prev) =>
        initialFilter === "unread"
          ? []
          : prev.map((item) => ({ ...item, read: true })),
      );
      setUnreadCount(0);
      toast.success(t("markedAllToast"));
      router.refresh();
    } catch {
      toast.error(t("markErrorToast"));
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <Block className="space-y-4 bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <BlockHeader
            as="h1"
            icon={<Bell />}
            title={t("pageTitle")}
            description={t("pageDescription")}
          />
          <Badge tone="primary" className="mt-0.5 tabular-nums">
            {unreadCount}
          </Badge>
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <Segmented
            label={t("filterLabel")}
            value={initialFilter}
            onChange={changeFilter}
            options={[
              { value: "all", label: t("filterAll") },
              { value: "unread", label: t("filterUnread") },
            ]}
          />
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyAll}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="size-4" aria-hidden />
              <span>{t("markAllRead")}</span>
            </Button>
          )}
        </div>
      </div>

      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => (
            <InnerBlock key={item.id} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="neutral">
                    {tDocs(`categories.${item.document.categorySlug}`)}
                  </Badge>
                  {!item.read && (
                    <Badge tone="primary">{t("unreadBadge")}</Badge>
                  )}
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatMunicipalDate(item.document.publishedAt, locale)} ·{" "}
                  {item.document.expedientCode}
                </span>
              </div>

              <h3 className="font-heading text-sm font-semibold text-foreground">
                <Link
                  href={`/documents/${item.document.id}`}
                  className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.document.title}
                </Link>
              </h3>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {item.document.sourceName}
                </span>
                <div className="ml-auto flex flex-wrap justify-end gap-2">
                  {!item.read && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => handleMarkRead(item.id)}
                    >
                      <Check className="size-3.5" aria-hidden />
                      <span>{t("markRead")}</span>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={item.document.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{tDocs("openOfficial")}</span>
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  </Button>
                </div>
              </div>
            </InnerBlock>
          ))}
        </div>
      ) : initialFilter === "unread" && initialData.totalCount > 0 ? (
        <InnerBlock className="py-8 text-center">
          <h3 className="font-semibold text-foreground">{t("allReadTitle")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("allReadDescription")}
          </p>
          <div className="mt-4 flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => changeFilter("all")}
            >
              {t("showAllAction")}
            </Button>
          </div>
        </InnerBlock>
      ) : (
        <InnerBlock className="py-8 text-center">
          <h3 className="font-semibold text-foreground">{t("emptyTitle")}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("emptyDescription")}
          </p>
          <div className="mt-4 flex justify-end">
            <Button asChild>
              <Link href="/seguiment">{t("emptyAction")}</Link>
            </Button>
          </div>
        </InnerBlock>
      )}
    </Block>
  );
}
