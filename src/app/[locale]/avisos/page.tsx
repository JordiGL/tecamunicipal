import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/config/routing";
import { Button } from "@/components/ui/button";
import { AlertsInbox } from "@/components/alerts/alerts-inbox";
import { getCurrentUser } from "@/server/auth/session";
import { listUserNotifications } from "@/server/notifications/notifications.service";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "alerts" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
  };
}

export default async function AlertsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const [t, user] = await Promise.all([
    getTranslations("alerts"),
    getCurrentUser(),
  ]);

  if (!user) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {t("pageTitle")}
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            {t("pageDescription")}
          </p>
        </div>

        <section className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-12 text-center shadow-sm">
          <span
            aria-hidden
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary"
          >
            <Bell className="size-6" />
          </span>
          <h2 className="font-semibold text-foreground">{t("signInTitle")}</h2>
          <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
            {t("signInDescription")}
          </p>
          <div className="mt-6 flex w-full justify-end">
            <Button asChild>
              <Link href="/opcions?tab=compte">{t("signInAction")}</Link>
            </Button>
          </div>
        </section>
      </div>
    );
  }

  const rawFilter = Array.isArray(sp.filter) ? sp.filter[0] : sp.filter;
  const filter: "all" | "unread" = rawFilter === "unread" ? "unread" : "all";
  const notifications = await listUserNotifications(user.id, filter);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          {t("pageTitle")}
        </h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          {t("pageDescription")}
        </p>
      </div>

      <AlertsInbox
        key={filter}
        initialData={notifications}
        initialFilter={filter}
      />
    </div>
  );
}
