import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { LoginPanel } from "@/components/auth/login-panel";
import { isGoogleOAuthConfigured } from "@/server/auth/google.service";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "login" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
    robots: { index: false, follow: false },
  };
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (user) {
    redirect(`/${locale}/seguiment`);
  }

  const rawAuth = Array.isArray(sp.auth) ? sp.auth[0] : sp.auth;

  return (
    <LoginPanel
      authStatus={rawAuth ?? null}
      googleEnabled={isGoogleOAuthConfigured()}
    />
  );
}
