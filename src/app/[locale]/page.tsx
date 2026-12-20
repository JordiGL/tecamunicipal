import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { HomeOverview } from "@/components/home/home-overview";
import { getCurrentUser } from "@/server/auth/session";
import { getHomeOverviewData } from "@/server/documents/documents.service";
import { getUnreadNotificationsCount } from "@/server/notifications/notifications.service";
import { listTopicsForUser } from "@/server/subscriptions/subscriptions.service";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "overview" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
  };
}

export default async function OverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [overview, user] = await Promise.all([
    getHomeOverviewData(),
    getCurrentUser(),
  ]);

  let userState = null;
  if (user) {
    const [unreadAlertsCount, topics] = await Promise.all([
      getUnreadNotificationsCount(user.id),
      listTopicsForUser(user.id),
    ]);
    userState = {
      unreadAlertsCount,
      followedTopicsCount: topics.filter((topic) => topic.active).length,
      totalTopicsCount: topics.length,
    };
  }

  return (
    <HomeOverview
      locale={locale}
      overview={overview}
      userState={userState}
    />
  );
}
