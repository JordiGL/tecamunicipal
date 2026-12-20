"use client";

import { useSearchParams } from "next/navigation";
import {
  HeartHandshake,
  Info,
  Landmark,
  Lock,
  Palette,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { APP, getAppDomain } from "@/config/app";
import { useRouter } from "@/config/routing";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import {
  AccountPanel,
  type PublicUserSummary,
} from "@/components/auth/account-panel";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { RemovalForm } from "@/components/removal/removal-form";
import { type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { PasskeySummaryDto } from "@/server/auth/passkeys.service";

type OptionTab = "sobre" | "retirada" | "privacitat" | "aparenca" | "compte";

const TABS: {
  id: OptionTab;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "sobre", icon: Info },
  { id: "retirada", icon: Trash2 },
  { id: "privacitat", icon: ShieldCheck },
  { id: "aparenca", icon: Palette },
  { id: "compte", icon: UserRound },
];

function isOptionTab(value: string | null): value is OptionTab {
  return TABS.some((tab) => tab.id === value);
}

export function OptionsTabs({
  initialTheme,
  currentUser,
  initialPasskeys,
}: {
  initialTheme: ThemePreference;
  currentUser: PublicUserSummary | null;
  initialPasskeys: PasskeySummaryDto[];
}) {
  const tOptions = useTranslations("options");
  const tAbout = useTranslations("about");
  const tRemoval = useTranslations("removal");
  const tPrivacy = useTranslations("privacy");
  const router = useRouter();
  const searchParams = useSearchParams();

  // La pestaña Compte solo se muestra cuando el usuario ha iniciado sesión.
  const visibleTabs = currentUser
    ? TABS
    : TABS.filter((tab) => tab.id !== "compte");

  const rawTab = searchParams.get("tab");
  const candidateTab: OptionTab = isOptionTab(rawTab) ? rawTab : "sobre";
  const activeTab: OptionTab =
    candidateTab === "compte" && !currentUser ? "sobre" : candidateTab;
  const initialRef = searchParams.get("ref") ?? "";
  const initialExp = searchParams.get("exp") ?? "";
  const domain = getAppDomain();

  function selectTab(next: OptionTab) {
    router.replace(next === "sobre" ? "/opcions" : `/opcions?tab=${next}`);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Barra de pestañas horizontales en la cabecera de la tarjeta */}
      <div className="border-b border-border p-4">
        <div
          role="tablist"
          aria-label={tOptions("tabsLabel")}
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border bg-muted p-1"
        >
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                onClick={() => selectTab(tab.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "bg-segment font-semibold text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span>{tOptions(`tabs.${tab.id}`)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenido de la pestaña activa */}
      <div
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        className="space-y-6 p-4 md:p-6"
      >
        {activeTab === "sobre" && (
          <>
            <p className="max-w-prose text-sm text-muted-foreground">
              {tAbout("pageDescription", { appName: APP.name })}
            </p>
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              <Block className="space-y-4">
                <BlockHeader
                  icon={<Landmark />}
                  title={tAbout("missionTitle")}
                  description={tAbout("missionDescription")}
                />
                <div className="space-y-3">
                  <InnerBlock className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      {tAbout("principleIndependentTitle")}
                    </h3>
                    <p className="max-w-prose text-sm text-muted-foreground">
                      {tAbout("principleIndependentBody", { appName: APP.name })}
                    </p>
                  </InnerBlock>
                  <InnerBlock className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      {tAbout("principleNoPdfTitle")}
                    </h3>
                    <p className="max-w-prose text-sm text-muted-foreground">
                      {tAbout("principleNoPdfBody")}
                    </p>
                  </InnerBlock>
                </div>
              </Block>

              <Block className="space-y-4">
                <BlockHeader
                  icon={<HeartHandshake />}
                  title={tAbout("supportTitle")}
                  description={tAbout("supportDescription")}
                />
                <InnerBlock className="space-y-4">
                  <p className="max-w-prose text-sm text-muted-foreground">
                    {tAbout("supportBody", { domain })}
                  </p>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => selectTab("retirada")}
                    >
                      {tAbout("supportAction")}
                    </Button>
                  </div>
                </InnerBlock>
              </Block>
            </div>
          </>
        )}

        {activeTab === "retirada" && (
          <>
            <p className="max-w-prose text-sm text-muted-foreground">
              {tRemoval("pageDescription")}
            </p>
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <RemovalForm
                key={`${initialRef}:${initialExp}`}
                initialReference={initialRef}
                initialExpedient={initialExp}
              />
              <Block>
                <BlockHeader
                  icon={<ShieldAlert />}
                  title={tRemoval("criteriaTitle")}
                  description={tRemoval("criteriaDescription")}
                />
              </Block>
            </div>
          </>
        )}

        {activeTab === "privacitat" && (
          <>
            <p className="max-w-prose text-sm text-muted-foreground">
              {tPrivacy("pageDescription", { appName: APP.name, domain })}
            </p>
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              <Block className="space-y-4">
                <BlockHeader
                  icon={<ShieldCheck />}
                  title={tPrivacy("publicBlockTitle")}
                  description={tPrivacy("publicBlockDescription")}
                />
                <InnerBlock>
                  <p className="max-w-prose text-sm text-muted-foreground">
                    {tPrivacy("publicBody")}
                  </p>
                </InnerBlock>
              </Block>

              <Block className="space-y-4">
                <BlockHeader
                  icon={<Lock />}
                  title={tPrivacy("accountsBlockTitle")}
                  description={tPrivacy("accountsBlockDescription")}
                />
                <div className="space-y-3">
                  <InnerBlock className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      {tPrivacy("accountsDataTitle")}
                    </h3>
                    <p className="max-w-prose text-sm text-muted-foreground">
                      {tPrivacy("accountsDataBody")}
                    </p>
                  </InnerBlock>
                  <InnerBlock className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      {tPrivacy("accountsRightsTitle")}
                    </h3>
                    <p className="max-w-prose text-sm text-muted-foreground">
                      {tPrivacy("accountsRightsBody")}
                    </p>
                  </InnerBlock>
                </div>
              </Block>
            </div>
          </>
        )}

        {activeTab === "aparenca" && (
          <>
            <p className="max-w-prose text-sm text-muted-foreground">
              {tOptions("appearanceIntro")}
            </p>
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              <Block className="space-y-4">
                <BlockHeader
                  icon={<Palette />}
                  title={tOptions("appearanceTitle")}
                  description={tOptions("appearanceDescription")}
                />
                <InnerBlock>
                  <ThemeSwitcher initialTheme={initialTheme} />
                </InnerBlock>
              </Block>
            </div>
          </>
        )}

        {activeTab === "compte" && currentUser && (
          <>
            <p className="max-w-prose text-sm text-muted-foreground">
              {tOptions("accountIntro")}
            </p>
            <AccountPanel
              currentUser={currentUser}
              initialPasskeys={initialPasskeys}
            />
          </>
        )}
      </div>
    </section>
  );
}
