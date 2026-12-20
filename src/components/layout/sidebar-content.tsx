"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bell,
  BookOpen,
  Bookmark,
  Briefcase,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Gavel,
  HandCoins,
  Inbox,
  Landmark,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Moon,
  Settings,
  Shield,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { APP, type Locale } from "@/config/app";
import { Link, usePathname, useRouter } from "@/config/routing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapse } from "@/components/ui/collapse";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { PublicUserSummary } from "@/components/auth/account-panel";
import { createPreference } from "@/lib/preference";
import { useThemePreference } from "@/hooks/useThemePreference";
import { type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

type GroupId = "activity" | "grantsAndContracts" | "tracking";

const VALID_GROUPS: GroupId[] = ["activity", "grantsAndContracts", "tracking"];

const useOpenGroups = createPreference<GroupId[]>(
  "sidebar_groups",
  ["activity", "tracking"],
  (value): value is GroupId[] =>
    Array.isArray(value) &&
    value.every((entry) => VALID_GROUPS.includes(entry as GroupId)),
);

interface GroupItem {
  id: string;
  href: string;
  labelKey:
    | "plens"
    | "ordenances"
    | "bans"
    | "subvencions"
    | "licitacions"
    | "trackingTopics"
    | "alertsInbox";
  icon: React.ComponentType<{ className?: string }>;
  category?: string;
  matchPath?: string;
}

interface NavGroup {
  id: GroupId;
  icon: React.ComponentType<{ className?: string }>;
  items: GroupItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "activity",
    icon: Landmark,
    items: [
      { id: "plens", href: "/documents?categoria=plens", labelKey: "plens", icon: Gavel, category: "plens" },
      { id: "ordenances", href: "/documents?categoria=ordenances", labelKey: "ordenances", icon: BookOpen, category: "ordenances" },
      { id: "bans", href: "/documents?categoria=bans", labelKey: "bans", icon: Megaphone, category: "bans" },
    ],
  },
  {
    id: "grantsAndContracts",
    icon: Briefcase,
    items: [
      { id: "subvencions", href: "/documents?categoria=subvencions", labelKey: "subvencions", icon: HandCoins, category: "subvencions" },
      { id: "licitacions", href: "/documents?categoria=licitacions", labelKey: "licitacions", icon: FileSpreadsheet, category: "licitacions" },
    ],
  },
  {
    id: "tracking",
    icon: Bell,
    items: [
      { id: "trackingTopics", href: "/seguiment", labelKey: "trackingTopics", icon: Bookmark, matchPath: "/seguiment" },
      { id: "alertsInbox", href: "/avisos", labelKey: "alertsInbox", icon: Inbox, matchPath: "/avisos" },
    ],
  },
];

export function SidebarContent({
  initialTheme,
  currentUser,
  unreadAlertsCount,
  onCloseMobile,
}: {
  initialTheme: ThemePreference;
  currentUser: PublicUserSummary | null;
  unreadAlertsCount: number;
  onCloseMobile?: () => void;
}) {
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");
  const tAuth = useTranslations("options.auth");
  const pathname = usePathname();
  const router = useRouter();
  const currentLocale = useLocale() as Locale;
  const searchParams = useSearchParams();
  const activeCategory = pathname === "/documents" ? searchParams.get("categoria") : null;

  const [openGroups, setOpenGroups] = useOpenGroups();
  const { isDark, toggleTheme } = useThemePreference(initialTheme);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        toast.error(tAuth("genericError"));
        return;
      }
      setLogoutOpen(false);
      onCloseMobile?.();
      toast.success(tAuth("signOutSuccess"));
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function toggleGroup(id: GroupId) {
    const next = openGroups.includes(id)
      ? openGroups.filter((group) => group !== id)
      : [...openGroups, id];
    setOpenGroups(next);
  }

  function handleLocaleSwitch(locale: Locale) {
    if (locale === currentLocale) return;
    const qs = searchParams.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { locale });
  }

  const isOverviewActive = pathname === "/";
  const isAllDocumentsActive = pathname === "/documents" && !activeCategory;
  const isLoginActive = pathname.startsWith("/login");
  const isOptionsActive =
    pathname.startsWith("/opcions") ||
    pathname.startsWith("/sobre") ||
    pathname.startsWith("/retirada") ||
    pathname.startsWith("/privacitat");

  return (
    <div className="flex h-full flex-col bg-card text-card-foreground">
      {/* Cabecera: logo a la izquierda, acceso a cuenta (y cerrar en móvil) a la derecha */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border px-3.5 lg:px-4">
        <Link
          href="/"
          onClick={onCloseMobile && isOverviewActive ? onCloseMobile : undefined}
          className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            aria-hidden
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary lg:h-9 lg:w-9"
          >
            <Landmark className="size-[18px]" />
          </span>
          <span className="truncate font-heading text-sm font-bold tracking-tight text-foreground lg:text-base">
            {APP.name}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          {currentUser ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={tNav("signOut")}
              title={`${tNav("signOut")} (${currentUser.email})`}
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut className="size-[18px]" aria-hidden />
            </Button>
          ) : (
            <Button
              variant={isLoginActive ? "default" : "outline"}
              size="icon"
              asChild
              aria-label={tNav("signInShort")}
              title={tNav("signIn")}
            >
              <Link
                href="/login"
                onClick={onCloseMobile && isLoginActive ? onCloseMobile : undefined}
              >
                <UserRound className="size-[18px]" aria-hidden />
              </Link>
            </Button>
          )}
          {onCloseMobile && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={tCommon("closeMenu")}
              title={tCommon("closeMenu")}
              onClick={onCloseMobile}
              className="lg:hidden"
            >
              <X className="size-[18px]" aria-hidden />
            </Button>
          )}
        </div>
      </div>

      {/* Cuerpo del menú con elemento principal y grupos plegables */}
      <nav
        aria-label={tCommon("mainNavigation")}
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        <p className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {tNav("menuLabel")}
        </p>

        <div className="space-y-2">
          <Link
            href="/"
            onClick={onCloseMobile && isOverviewActive ? onCloseMobile : undefined}
            aria-current={isOverviewActive ? "page" : undefined}
            className={cn(
              "flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isOverviewActive
                ? "border-transparent bg-muted-strong font-semibold text-foreground"
                : "border-border bg-muted/20 font-medium text-foreground hover:bg-hover",
            )}
          >
            <LayoutDashboard className="size-[18px] shrink-0" aria-hidden />
            <span className="truncate">{tNav("overview")}</span>
          </Link>

          <Link
            href="/documents"
            onClick={onCloseMobile && isAllDocumentsActive ? onCloseMobile : undefined}
            aria-current={isAllDocumentsActive ? "page" : undefined}
            className={cn(
              "flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isAllDocumentsActive
                ? "border-transparent bg-muted-strong font-semibold text-foreground"
                : "border-border bg-muted/20 font-medium text-foreground hover:bg-hover",
            )}
          >
            <FileText className="size-[18px] shrink-0" aria-hidden />
            <span className="truncate">{tNav("documents")}</span>
          </Link>
        </div>

        <div className="space-y-2.5">
          {NAV_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            const isOpen = openGroups.includes(group.id);
            return (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border border-border bg-muted/20"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleGroup(group.id)}
                  className="flex min-h-11 w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <GroupIcon className="size-[18px] shrink-0 text-foreground" aria-hidden />
                    <span className="truncate">{tNav(`groups.${group.id}`)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge tone="neutral" className="px-2 py-0.5 tabular-nums">
                      {group.items.length}
                    </Badge>
                    <ChevronDown
                      aria-hidden
                      className={cn(
                        "size-4 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180",
                      )}
                    />
                  </span>
                </button>

                <Collapse open={isOpen}>
                  <div className="space-y-0.5 border-t border-border px-2 py-2">
                    {group.items.map((item) => {
                      const ItemIcon = item.icon;
                      const active = item.category
                        ? pathname === "/documents" && activeCategory === item.category
                        : Boolean(item.matchPath && pathname.startsWith(item.matchPath));
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={onCloseMobile && active ? onCloseMobile : undefined}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex min-h-10 w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active
                              ? "bg-muted-strong font-semibold text-foreground"
                              : "text-muted-foreground hover:bg-hover hover:text-foreground",
                          )}
                        >
                          <ItemIcon className="size-[18px] shrink-0" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">
                            {tNav(`items.${item.labelKey}`)}
                          </span>
                          {item.id === "alertsInbox" && unreadAlertsCount > 0 && (
                            <Badge tone="primary" className="px-1.5 py-0.5 tabular-nums">
                              {unreadAlertsCount}
                            </Badge>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </Collapse>
              </div>
            );
          })}
        </div>

        {currentUser?.role === "admin" && (
          <Link
            href="/admin"
            onClick={
              onCloseMobile && pathname.startsWith("/admin")
                ? onCloseMobile
                : undefined
            }
            aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            className={cn(
              "flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              pathname.startsWith("/admin")
                ? "border-transparent bg-muted-strong font-semibold text-foreground"
                : "border-border bg-muted/20 font-medium text-foreground hover:bg-hover",
            )}
          >
            <Shield className="size-[18px] shrink-0" aria-hidden />
            <span className="truncate">{tNav("admin")}</span>
          </Link>
        )}
      </nav>

      {/* Pie compacto en una sola fila: idioma a la izquierda, tema + opciones a la derecha */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-4 py-3">
        <div
          role="group"
          aria-label={tNav("languageLabel")}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted p-1"
        >
          {APP.locales.map((locale) => {
            const active = locale === currentLocale;
            return (
              <button
                key={locale}
                type="button"
                aria-pressed={active}
                onClick={() => handleLocaleSwitch(locale)}
                className={cn(
                  "inline-flex h-8 min-w-9 items-center justify-center rounded-md px-2.5 text-xs font-bold uppercase transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {locale}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label={
              isDark ? tNav("toggleThemeToLight") : tNav("toggleThemeToDark")
            }
            title={
              isDark ? tNav("toggleThemeToLight") : tNav("toggleThemeToDark")
            }
          >
            {isDark ? (
              <Sun className="size-[18px]" aria-hidden />
            ) : (
              <Moon className="size-[18px]" aria-hidden />
            )}
          </Button>

          <Button
            variant={isOptionsActive ? "default" : "outline"}
            size="icon"
            asChild
            aria-label={tNav("options")}
            title={tNav("options")}
          >
            <Link
              href="/opcions"
              onClick={onCloseMobile && isOptionsActive ? onCloseMobile : undefined}
              aria-current={isOptionsActive ? "page" : undefined}
            >
              <Settings className="size-[18px]" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={logoutOpen}
        icon={<LogOut className="size-5" />}
        title={tAuth("signOutDialogTitle")}
        description={tAuth("signOutDialogDescription")}
        cancelLabel={tCommon("cancel")}
        confirmLabel={tAuth("signOutConfirm")}
        confirmDisabled={loggingOut}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}
