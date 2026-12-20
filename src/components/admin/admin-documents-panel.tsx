"use client";

import { useState } from "react";
import { ChevronDown, FileText, Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Block, BlockHeader } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useModalTarget } from "@/hooks/useModalTarget";
import type { DocumentStatusValue } from "@/lib/admin-schema";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/document-filters";
import { formatMunicipalDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import type {
  AdminDocumentDto,
  AdminSourceDto,
} from "@/server/admin/admin.service";

const STATUS_BADGE: Record<
  DocumentStatusValue,
  { tone: "success" | "warning" | "danger"; key: "statusPublished" | "statusHidden" | "statusRemoved" }
> = {
  PUBLISHED: { tone: "success", key: "statusPublished" },
  HIDDEN: { tone: "warning", key: "statusHidden" },
  REMOVED: { tone: "danger", key: "statusRemoved" },
};

export function AdminDocumentsPanel({
  initialDocuments,
  sources,
}: {
  initialDocuments: AdminDocumentDto[];
  sources: AdminSourceDto[];
}) {
  const t = useTranslations("admin.documents");
  const tDocs = useTranslations("documents");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  const [documents, setDocuments] = useState(initialDocuments);
  const [recentId, setRecentId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const removeModal = useModalTarget<AdminDocumentDto>();

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [docType, setDocType] = useState("");
  const [expedientCode, setExpedientCode] = useState("");
  const [publishedAt, setPublishedAt] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [categorySlug, setCategorySlug] = useState<CategorySlug>("plens");
  const [sourceId, setSourceId] = useState(sources[0]?.id ?? "");
  const [officialUrl, setOfficialUrl] = useState("");
  const [notifySubscribers, setNotifySubscribers] = useState(true);

  function resetCreateForm() {
    setTitle("");
    setSummary("");
    setDocType("");
    setExpedientCode("");
    setOfficialUrl("");
    setNotifySubscribers(true);
  }

  async function handleCreate() {
    setSaving(true);
    try {
      const response = await fetch("/api/admin/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          docType,
          expedientCode,
          publishedAt,
          officialUrl,
          categorySlug,
          sourceId,
          status: "PUBLISHED",
          notifySubscribers,
        }),
      });
      const data = (await response.json()) as {
        document?: AdminDocumentDto;
        notifiedCount?: number;
        error?: string;
      };
      if (!response.ok || !data.document) {
        toast.error(
          data.error === "DUPLICATE_EXPEDIENT"
            ? t("duplicateExpedient")
            : t("errorToast"),
        );
        return;
      }

      const created = data.document;
      setDocuments((prev) => [created, ...prev]);
      setCreateOpen(false);
      resetCreateForm();
      // Resaltado temporal de 1,5 s según ANIMACIONES.md
      setRecentId(created.id);
      window.setTimeout(() => setRecentId(null), 1500);
      toast.success(t("createdToast", { count: data.notifiedCount ?? 0 }));
    } catch {
      toast.error(t("errorToast"));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(doc: AdminDocumentDto, status: DocumentStatusValue) {
    setBusyId(doc.id);
    try {
      const response = await fetch(`/api/admin/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        toast.error(t("errorToast"));
        return;
      }
      const data = (await response.json()) as { document: AdminDocumentDto };
      setDocuments((prev) =>
        prev.map((item) => (item.id === doc.id ? data.document : item)),
      );
      toast.success(t("updatedToast"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <Block className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <BlockHeader
              icon={<FileText />}
              title={t("blockTitle")}
              description={t("blockDescription")}
            />
            <Badge tone="primary" className="mt-0.5 tabular-nums">
              {documents.length}
            </Badge>
          </div>
          <div className="ml-auto flex justify-end">
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" aria-hidden />
              <span>{t("newButton")}</span>
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {documents.map((doc) => {
            const badge = STATUS_BADGE[doc.status];
            return (
              <article
                key={doc.id}
                className={cn(
                  "space-y-2.5 rounded-lg border border-border bg-muted/30 px-4 py-3 transition-[box-shadow,background-color] duration-200",
                  recentId === doc.id && "bg-primary/10 ring-2 ring-primary/50",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={badge.tone}>{t(badge.key)}</Badge>
                    <Badge tone="neutral">
                      {tDocs(`categories.${doc.categorySlug}`)}
                    </Badge>
                    <Badge tone="neutral">{doc.docType}</Badge>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {formatMunicipalDate(doc.publishedAt, locale)} ·{" "}
                    {doc.expedientCode}
                  </span>
                </div>

                <div>
                  <h3 className="font-heading text-sm font-semibold text-foreground">
                    {doc.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {doc.sourceName}
                  </p>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  {doc.status !== "PUBLISHED" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === doc.id}
                      onClick={() => handleStatusChange(doc, "PUBLISHED")}
                    >
                      {t("actionPublish")}
                    </Button>
                  )}
                  {doc.status === "PUBLISHED" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === doc.id}
                      onClick={() => handleStatusChange(doc, "HIDDEN")}
                    >
                      {t("actionHide")}
                    </Button>
                  )}
                  {doc.status !== "REMOVED" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === doc.id}
                      onClick={() => removeModal.show(doc)}
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      <span>{t("actionRemove")}</span>
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </Block>

      <ConfirmDialog
        open={createOpen}
        asForm
        wide
        icon={<FileText className="size-5" />}
        title={t("dialogTitle")}
        description={t("dialogDescription")}
        cancelLabel={tCommon("cancel")}
        confirmLabel={t("confirmCreate")}
        confirmDisabled={saving}
        onCancel={() => setCreateOpen(false)}
        onConfirm={handleCreate}
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-doc-title"
              className="block text-xs font-bold uppercase text-muted-foreground"
            >
              {t("fieldTitle")}
            </label>
            <Input
              id="admin-doc-title"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-doc-summary"
              className="block text-xs font-bold uppercase text-muted-foreground"
            >
              {t("fieldSummary")}
            </label>
            <textarea
              id="admin-doc-summary"
              required
              rows={3}
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-doc-exp"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldExpedient")}
              </label>
              <Input
                id="admin-doc-exp"
                required
                value={expedientCode}
                onChange={(event) => setExpedientCode(event.target.value)}
                className="w-40 font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-doc-date"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldDate")}
              </label>
              <Input
                id="admin-doc-date"
                type="date"
                required
                value={publishedAt}
                onChange={(event) => setPublishedAt(event.target.value)}
                className="w-44 tabular-nums"
              />
            </div>

            <div className="min-w-[180px] flex-1 space-y-1.5">
              <label
                htmlFor="admin-doc-type"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldType")}
              </label>
              <Input
                id="admin-doc-type"
                required
                value={docType}
                onChange={(event) => setDocType(event.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-doc-cat"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldCategory")}
              </label>
              <div className="relative w-56">
                <select
                  id="admin-doc-cat"
                  value={categorySlug}
                  onChange={(event) =>
                    setCategorySlug(event.target.value as CategorySlug)
                  }
                  className="h-10 w-full appearance-none rounded-md border border-input bg-card pl-3 pr-9 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
                >
                  {CATEGORY_SLUGS.map((slug) => (
                    <option key={slug} value={slug}>
                      {tDocs(`categories.${slug}`)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-doc-source"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldSource")}
              </label>
              <div className="relative w-64">
                <select
                  id="admin-doc-source"
                  value={sourceId}
                  onChange={(event) => setSourceId(event.target.value)}
                  className="h-10 w-full appearance-none rounded-md border border-input bg-card pl-3 pr-9 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
                >
                  {sources.map((src) => (
                    <option key={src.id} value={src.id}>
                      {src.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-doc-url"
              className="block text-xs font-bold uppercase text-muted-foreground"
            >
              {t("fieldUrl")}
            </label>
            <Input
              id="admin-doc-url"
              type="url"
              required
              value={officialUrl}
              onChange={(event) => setOfficialUrl(event.target.value)}
            />
          </div>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm">
            <span>{t("fieldNotify")}</span>
            <Switch
              checked={notifySubscribers}
              onCheckedChange={setNotifySubscribers}
            />
          </label>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={removeModal.isOpen}
        destructive
        icon={<Trash2 className="size-5" />}
        title={t("removeDialogTitle", {
          title: removeModal.target?.title ?? "",
        })}
        description={t("removeDialogDescription")}
        cancelLabel={tCommon("cancel")}
        confirmLabel={t("removeConfirm")}
        confirmDisabled={busyId !== null}
        onCancel={removeModal.close}
        onConfirm={async () => {
          if (!removeModal.target) return;
          await handleStatusChange(removeModal.target, "REMOVED");
          removeModal.close();
        }}
      />
    </>
  );
}
