import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Source_Sans_3,
} from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Toaster } from "sonner";

import "@/app/globals.css";
import { APP, type Locale } from "@/config/app";
import { AppShell } from "@/components/layout/app-shell";
import { isThemePreference, type ThemePreference } from "@/lib/theme";
import { getCurrentUser } from "@/server/auth/session";
import { getUnreadNotificationsCount } from "@/server/notifications/notifications.service";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-code",
  display: "swap",
});

function isValidLocale(value: string): value is Locale {
  return APP.locales.some((locale) => locale === value);
}

export function generateStaticParams() {
  return APP.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });

  const languages: Record<string, string> = {};
  for (const loc of APP.locales) {
    languages[loc] = `${APP.url}/${loc}`;
  }

  return {
    metadataBase: new URL(APP.url),
    title: {
      default: t("defaultTitle", { appName: APP.name }),
      template: `%s · ${APP.name}`,
    },
    description: t("description"),
    robots: APP.indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    alternates: {
      canonical: `${APP.url}/${locale}`,
      languages,
    },
    openGraph: {
      title: t("defaultTitle", { appName: APP.name }),
      description: t("description"),
      url: `${APP.url}/${locale}`,
      siteName: APP.name,
      locale,
      type: "website",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  setRequestLocale(locale);

  const [messages, cookieStore, user] = await Promise.all([
    getMessages(),
    cookies(),
    getCurrentUser(),
  ]);

  const unreadAlertsCount = user
    ? await getUnreadNotificationsCount(user.id).catch(() => 0)
    : 0;

  const rawTheme = cookieStore.get(APP.themeCookie)?.value;
  const initialTheme: ThemePreference = isThemePreference(rawTheme)
    ? rawTheme
    : "system";

  // Solo si el tema es "system" comprobamos prefers-color-scheme antes del primer pintado.
  const systemThemeScript =
    initialTheme === "system"
      ? `(function(){try{if(window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.classList.add('dark');}}catch(e){}})();`
      : null;

  return (
    <html
      lang={locale}
      className={`${plusJakarta.variable} ${sourceSans.variable} ${jetbrainsMono.variable} ${initialTheme === "dark" ? "dark" : ""}`}
      suppressHydrationWarning
    >
      <head>
        {systemThemeScript && (
          <script dangerouslySetInnerHTML={{ __html: systemThemeScript }} />
        )}
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <AppShell
            initialTheme={initialTheme}
            currentUser={user ? { email: user.email, role: user.role } : null}
            unreadAlertsCount={unreadAlertsCount}
          >
            {children}
          </AppShell>
          <Toaster
            position="bottom-right"
            closeButton
            toastOptions={{
              style: {
                background: "var(--card)",
                color: "var(--foreground)",
                border: "1px solid var(--border)",
              },
            }}
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
