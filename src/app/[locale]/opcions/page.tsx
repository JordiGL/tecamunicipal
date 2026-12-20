import { Suspense } from "react";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { APP } from "@/config/app";
import { OptionsTabs } from "@/components/options/options-tabs";
import { isThemePreference, type ThemePreference } from "@/lib/theme";
import { isGoogleOAuthConfigured } from "@/server/auth/google.service";
import { listUserPasskeys } from "@/server/auth/passkeys.service";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "options" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
  };
}

export default async function OptionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, cookieStore, user] = await Promise.all([
    getTranslations("options"),
    cookies(),
    getCurrentUser(),
  ]);
  const initialPasskeys = user
    ? await listUserPasskeys(user.id).catch(() => [])
    : [];
  const rawTheme = cookieStore.get(APP.themeCookie)?.value;
  const initialTheme: ThemePreference = isThemePreference(rawTheme)
    ? rawTheme
    : "system";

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

      <Suspense fallback={null}>
        <OptionsTabs
          initialTheme={initialTheme}
          currentUser={user ? { email: user.email, role: user.role } : null}
          googleEnabled={isGoogleOAuthConfigured()}
          initialPasskeys={initialPasskeys}
        />
      </Suspense>
    </div>
  );
}
