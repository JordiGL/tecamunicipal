"use client";

import { useState } from "react";
import { Globe, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { AdminSourceDto } from "@/server/admin/admin.service";

export function AdminSourcesPanel({
  initialSources,
}: {
  initialSources: AdminSourceDto[];
}) {
  const t = useTranslations("admin.sources");
  const [sources, setSources] = useState(initialSources);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleToggleActive(source: AdminSourceDto, active: boolean) {
    setBusyId(source.id);
    try {
      const response = await fetch(`/api/admin/sources/${source.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active }),
      });
      if (!response.ok) {
        toast.error(t("errorToast"));
        return;
      }
      const data = (await response.json()) as { source: AdminSourceDto };
      setSources((prev) =>
        prev.map((item) => (item.id === source.id ? data.source : item)),
      );
      toast.success(t("updatedToast"));
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const response = await fetch("/api/admin/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, baseUrl }),
      });
      const data = (await response.json()) as {
        source?: AdminSourceDto;
        error?: string;
      };
      if (!response.ok || !data.source) {
        toast.error(
          data.error === "DUPLICATE_SLUG" ? t("duplicateSlug") : t("errorToast"),
        );
        return;
      }
      setSources((prev) => [...prev, data.source!]);
      setSlug("");
      setName("");
      setBaseUrl("");
      toast.success(t("createdToast"));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <Block className="space-y-4">
        <BlockHeader
          icon={<Globe />}
          title={t("listTitle")}
          description={t("listDescription")}
        />
        <div className="space-y-3">
          {sources.map((src) => (
            <InnerBlock
              key={src.id}
              className="flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {src.name}
                  </span>
                  <Badge tone="neutral" className="tabular-nums">
                    {t("docsCount", { count: src.documentCount })}
                  </Badge>
                </div>
                <p className="break-all font-mono text-xs text-muted-foreground">
                  {src.baseUrl}
                </p>
              </div>
              <Switch
                checked={src.active}
                disabled={busyId === src.id}
                aria-label={t("activeLabel", { name: src.name })}
                onCheckedChange={(checked) => handleToggleActive(src, checked)}
              />
            </InnerBlock>
          ))}
        </div>
      </Block>

      <Block className="space-y-4">
        <BlockHeader
          icon={<Plus />}
          title={t("newTitle")}
          description={t("newDescription")}
        />
        <InnerBlock>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="source-slug"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldSlug")}
              </label>
              <Input
                id="source-slug"
                required
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                className="w-48 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="source-name"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldName")}
              </label>
              <Input
                id="source-name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="source-url"
                className="block text-xs font-bold uppercase text-muted-foreground"
              >
                {t("fieldUrl")}
              </label>
              <Input
                id="source-url"
                type="url"
                required
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={creating}>
                {t("submit")}
              </Button>
            </div>
          </form>
        </InnerBlock>
      </Block>
    </div>
  );
}
