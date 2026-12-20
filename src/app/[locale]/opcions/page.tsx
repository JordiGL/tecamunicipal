import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { APP } from "@/config/app";
import { OptionsTabs } from "@/components/options/options-tabs";
import { isThemePreference, type ThemePreference } from "@/lib/theme";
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
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const [t, cookieStore, user] = await Promise.all([
    getTranslations("options"),
    cookies(),
    getCurrentUser(),
  ]);

  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const rawAuth = Array.isArray(sp.auth) ? sp.auth[0] : sp.auth;
  if (!user && rawTab === "compte") {
    redirect(
      rawAuth
        ? `/${locale}/login?auth=${encodeURIComponent(rawAuth)}`
        : `/${locale}/login`,
    );
  }

  const initialPasskeys = user
    ? await listUserPasskeys(user.id).catch(() => [])
    : [];
  const rawTheme = cookieStore.get(APP.themeCookie)?.value;
  const initialTheme: ThemePreference = isThemePreference(rawTheme)
    ? rawTheme
    : "system";

  return (
    <>
      <h1 className="sr-only">{t("pageTitle")}</h1>
      <Suspense fallback={null}>
        <OptionsTabs
          initialTheme={initialTheme}
          currentUser={user ? { email: user.email, role: user.role } : null}
          initialPasskeys={initialPasskeys}
        />
      </Suspense>
    </>
  );
}
