"use client";

import { useState } from "react";
import { Bookmark, ChevronDown, Info, Pause, Play, Rss } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link, useRouter } from "@/config/routing";
import { Badge } from "@/components/ui/badge";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { Collapse } from "@/components/ui/collapse";
import { Switch } from "@/components/ui/switch";
import {
  ALERT_FREQUENCIES,
  type AlertFrequencyValue,
} from "@/lib/subscription-schema";
import { cn } from "@/lib/utils";
import type { TopicSubscriptionItem } from "@/server/subscriptions/subscriptions.service";

const FREQ_LABEL_KEY: Record<
  AlertFrequencyValue,
  "frequencyImmediate" | "frequencyDaily" | "frequencyWeekly"
> = {
  IMMEDIATE: "frequencyImmediate",
  DAILY: "frequencyDaily",
  WEEKLY: "frequencyWeekly",
};

export function TrackingTopics({
  initialTopics,
  isAuthenticated,
}: {
  initialTopics: TopicSubscriptionItem[];
  isAuthenticated: boolean;
}) {
  const t = useTranslations("tracking");
  const locale = useLocale();
  const router = useRouter();
  const [topics, setTopics] = useState<TopicSubscriptionItem[]>(initialTopics);
  const [expanded, setExpanded] = useState<string | null>(
    initialTopics.find((item) => item.active)?.slug ?? initialTopics[0]?.slug ?? null,
  );
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);

  const activeTopics = topics.filter((item) => item.active);
  const allPaused =
    activeTopics.length > 0 && activeTopics.every((item) => item.paused);

  async function saveSubscription(
    topic: TopicSubscriptionItem,
    patch: { active?: boolean; frequency?: AlertFrequencyValue; paused?: boolean },
  ) {
    if (!isAuthenticated) return;
    setBusySlug(topic.slug);
    try {
      const response = await fetch("/api/subscriptions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categorySlug: topic.slug,
          active: patch.active ?? topic.active,
          frequency: patch.frequency ?? topic.frequency,
          paused: patch.paused ?? topic.paused,
        }),
      });
      if (!response.ok) throw new Error("SAVE_FAILED");
      const data = (await response.json()) as { items: TopicSubscriptionItem[] };
      setTopics(data.items);
      if (patch.active === true) {
        setExpanded(topic.slug);
      }
      toast.success(t("savedToast"));
      router.refresh();
    } catch {
      toast.error(t("saveErrorToast"));
    } finally {
      setBusySlug(null);
    }
  }

  async function handlePauseAllToggle() {
    if (!isAuthenticated || activeTopics.length === 0) return;
    setBusyAll(true);
    try {
      const response = await fetch("/api/subscriptions/pause-all", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paused: !allPaused }),
      });
      if (!response.ok) throw new Error("PAUSE_FAILED");
      const data = (await response.json()) as { items: TopicSubscriptionItem[] };
      setTopics(data.items);
      toast.success(t("savedToast"));
    } catch {
      toast.error(t("saveErrorToast"));
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {t("pageTitle")}
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            {t("pageDescription")}
          </p>
        </div>

        <div className="ml-auto flex flex-wrap justify-end gap-2">
          {isAuthenticated ? (
            <>
              {activeTopics.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busyAll}
                  onClick={handlePauseAllToggle}
                >
                  {allPaused ? (
                    <Play className="size-4" aria-hidden />
                  ) : (
                    <Pause className="size-4" aria-hidden />
                  )}
                  <span>{allPaused ? t("resumeAll") : t("pauseAll")}</span>
                </Button>
              )}
              <Button asChild>
                <Link href="/avisos">{t("goToAlerts")}</Link>
              </Button>
            </>
          ) : (
            <Button asChild>
              <Link href="/opcions?tab=compte">{t("signInAction")}</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Dos columnas independientes según BLOQUES.md */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Block className="space-y-4 bg-card">
          <BlockHeader
            icon={<Bookmark />}
            title={t("blockTitle")}
            description={t("blockDescription")}
          />

          <div className="space-y-3">
            {topics.map((topic) => {
              const isOpen = expanded === topic.slug;
              const title = t(`topics.${topic.slug}.title`);
              const description = t(`topics.${topic.slug}.description`);

              return (
                <InnerBlock key={topic.slug} className="p-0">
                  <div className="flex items-start justify-between gap-3 px-4 py-3">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : topic.slug)}
                      className="flex min-w-0 flex-1 flex-col gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="min-w-0 space-y-0.5">
                        <span className="block text-sm font-semibold text-foreground">
                          {title}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {description}
                        </span>
                      </span>

                      <span className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                        {topic.active && topic.paused && (
                          <Badge tone="warning">{t("pausedBadge")}</Badge>
                        )}
                        {topic.active && !topic.paused && (
                          <Badge tone="primary">
                            {t(FREQ_LABEL_KEY[topic.frequency])}
                          </Badge>
                        )}
                        <Badge tone="neutral" className="tabular-nums">
                          {t("docsCount", { count: topic.documentCount })}
                        </Badge>
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                            isOpen && "rotate-180",
                          )}
                        />
                      </span>
                    </button>

                    {isAuthenticated && (
                      <div className="pt-0.5">
                        <Switch
                          checked={topic.active}
                          disabled={busySlug === topic.slug}
                          aria-label={t("followTopicLabel", { topic: title })}
                          onCheckedChange={(checked) =>
                            saveSubscription(topic, { active: checked, paused: false })
                          }
                        />
                      </div>
                    )}
                  </div>

                  <Collapse open={isOpen}>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs">
                      {isAuthenticated ? (
                        topic.active ? (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <label
                                htmlFor={`freq-${topic.slug}`}
                                className="font-bold uppercase text-muted-foreground"
                              >
                                {t("frequencyLabel")}
                              </label>
                              <div className="relative w-44">
                                <select
                                  id={`freq-${topic.slug}`}
                                  value={topic.frequency}
                                  disabled={busySlug === topic.slug}
                                  onChange={(event) =>
                                    saveSubscription(topic, {
                                      frequency: event.target.value as AlertFrequencyValue,
                                    })
                                  }
                                  className="h-9 w-full appearance-none rounded-md border border-input bg-card pl-3 pr-9 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
                                >
                                  {ALERT_FREQUENCIES.map((freq) => (
                                    <option key={freq} value={freq}>
                                      {t(FREQ_LABEL_KEY[freq])}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown
                                  aria-hidden
                                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                />
                              </div>
                            </div>

                            <label className="flex items-center gap-2 text-muted-foreground">
                              <span>{t("pauseTopicLabel")}</span>
                              <Switch
                                checked={topic.paused}
                                disabled={busySlug === topic.slug}
                                onCheckedChange={(paused) =>
                                  saveSubscription(topic, { paused })
                                }
                              />
                            </label>
                          </>
                        ) : (
                          <span className="text-muted-foreground">
                            {t("blockDescription")}
                          </span>
                        )
                      ) : (
                        <div className="flex w-full items-center justify-between gap-3">
                          <span className="text-muted-foreground">
                            {t("frequencyLabel")}:{" "}
                            <strong className="text-foreground">
                              {t(FREQ_LABEL_KEY[topic.frequency])}
                            </strong>
                          </span>
                          <Button variant="outline" size="sm" asChild>
                            <Link href="/opcions?tab=compte">
                              {t("signInAction")}
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  </Collapse>
                </InnerBlock>
              );
            })}
          </div>
        </Block>

        <div className="space-y-4">
          <Block className="space-y-4 bg-card">
            <BlockHeader
              icon={<Info />}
              title={
                isAuthenticated
                  ? t("activeSummaryTitle")
                  : t("accountNoteTitle")
              }
              description={
                isAuthenticated
                  ? t("activeSummaryDescription", {
                      activeCount: activeTopics.length,
                      totalCount: topics.length,
                    })
                  : t("accountNoteDescription")
              }
            />
            <InnerBlock className="flex justify-end">
              <Button variant="outline" asChild>
                <Link href="/">{t("goToDocuments")}</Link>
              </Button>
            </InnerBlock>
          </Block>

          <Block className="space-y-4 bg-card">
            <BlockHeader
              icon={<Rss />}
              title={t("rssTitle")}
              description={t("rssDescription")}
            />
            <InnerBlock className="flex justify-end">
              <Button variant="outline" asChild>
                <a
                  href={`/api/rss?locale=${locale}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Rss className="size-4" aria-hidden />
                  <span>{t("rssOpenAll")}</span>
                </a>
              </Button>
            </InnerBlock>
          </Block>
        </div>
      </div>
    </div>
  );
}
