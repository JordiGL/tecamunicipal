import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { TrackingTopics } from "@/components/tracking/tracking-topics";
import { getCurrentUser } from "@/server/auth/session";
import {
  listTopicsForUser,
  listTopicsForVisitor,
} from "@/server/subscriptions/subscriptions.service";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tracking" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
  };
}

export default async function TrackingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  const topics = user
    ? await listTopicsForUser(user.id)
    : await listTopicsForVisitor();

  return (
    <TrackingTopics
      initialTopics={topics}
      isAuthenticated={Boolean(user)}
    />
  );
}
