"use client";

import { Suspense, useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";

import { APP } from "@/config/app";
import { Link, usePathname } from "@/config/routing";
import { Button } from "@/components/ui/button";
import { SidebarContent } from "@/components/layout/sidebar-content";
import type { PublicUserSummary } from "@/components/auth/account-panel";
import { useCloseOnBack } from "@/lib/close-on-back";
import { type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

function getMobileTitleKey(
  pathname: string,
): "overview" | "documents" | "login" | "tracking" | "alerts" | "options" | "admin" | "about" | "removal" | "privacy" {
  if (pathname.startsWith("/documents")) return "documents";
  if (pathname.startsWith("/login")) return "login";
  if (pathname.startsWith("/seguiment")) return "tracking";
  if (pathname.startsWith("/avisos")) return "alerts";
  if (pathname.startsWith("/opcions")) return "options";
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/sobre")) return "about";
  if (pathname.startsWith("/retirada")) return "removal";
  if (pathname.startsWith("/privacitat")) return "privacy";
  return "overview";
}

export function AppShell({
  initialTheme,
  currentUser,
  unreadAlertsCount,
  children,
}: {
  initialTheme: ThemePreference;
  currentUser: PublicUserSummary | null;
  unreadAlertsCount: number;
  children: React.ReactNode;
}) {
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");
  const pathname = usePathname();
  const [openedAtPath, setOpenedAtPath] = useState<string | null>(null);
  const drawerOpen = openedAtPath === pathname;
  const closeDrawer = () => setOpenedAtPath(null);

  useCloseOnBack(drawerOpen, closeDrawer);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenedAtPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const mobileTitleKey = getMobileTitleKey(pathname);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {tCommon("skipToContent")}
      </a>

      {/* Menú lateral fijo en ordenador (280 px según PLANTILLA.md punto 7) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[280px] lg:border-r lg:border-border lg:bg-card">
        <Suspense fallback={null}>
          <SidebarContent
            initialTheme={initialTheme}
            currentUser={currentUser}
            unreadAlertsCount={unreadAlertsCount}
          />
        </Suspense>
      </aside>

      {/* Cabecera fija en móvil */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={tCommon("openMenu")}
          aria-expanded={drawerOpen}
          title={tCommon("openMenu")}
          onClick={() => setOpenedAtPath(pathname)}
        >
          <Menu className="size-[18px]" aria-hidden />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-sm font-bold text-foreground">
            {mobileTitleKey === "overview" ? APP.name : tNav(mobileTitleKey)}
          </p>
        </div>
      </header>

      {/* Hoja lateral móvil: entra desde la izquierda en 300 ms */}
      <div
        inert={!drawerOpen}
        className={cn(
          "fixed inset-0 z-40 lg:hidden",
          drawerOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <div
          aria-hidden
          onClick={closeDrawer}
          className={cn(
            "fixed inset-0 bg-foreground/40 transition-opacity duration-300",
            drawerOpen ? "opacity-100 ease-out" : "opacity-0 ease-in",
          )}
        />
        <aside
          aria-label={tCommon("mainNavigation")}
          className={cn(
            "fixed inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-border bg-card shadow-lg transition-transform duration-300",
            drawerOpen ? "translate-x-0 ease-out" : "-translate-x-full ease-in",
          )}
        >
          <Suspense fallback={null}>
            <SidebarContent
              initialTheme={initialTheme}
              currentUser={currentUser}
              unreadAlertsCount={unreadAlertsCount}
              onCloseMobile={closeDrawer}
            />
          </Suspense>
        </aside>
      </div>

      {/* Contenido principal con fondo de cuadrícula sutil y tarjetas legibles */}
      <div className="bg-grid-subtle lg:pl-[280px]">
        <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-7xl flex-col justify-between px-4 py-6 lg:min-h-dvh lg:px-8 lg:py-8">
          <main id="main-content" className="flex min-w-0 flex-1 flex-col">
            {children}
          </main>

          <footer className="mt-8 rounded-2xl border border-border bg-card px-4 py-3.5 text-xs text-muted-foreground shadow-sm lg:px-5">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <p>{tCommon("independentNotice")}</p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/opcions?tab=sobre"
                  className="underline underline-offset-4 transition-colors duration-150 hover:text-foreground"
                >
                  {tNav("support")}
                </Link>
                <Link
                  href="/opcions?tab=retirada"
                  className="underline underline-offset-4 transition-colors duration-150 hover:text-foreground"
                >
                  {tNav("removal")}
                </Link>
                <Link
                  href="/opcions?tab=privacitat"
                  className="underline underline-offset-4 transition-colors duration-150 hover:text-foreground"
                >
                  {tNav("privacy")}
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
