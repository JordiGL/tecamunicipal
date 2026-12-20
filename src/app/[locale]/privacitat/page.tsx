import type { Metadata } from "next";
import { Lock, ShieldCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { APP, getAppDomain } from "@/config/app";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription", {
      appName: APP.name,
      domain: getAppDomain(),
    }),
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const domain = getAppDomain();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          {t("pageTitle")}
        </h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          {t("pageDescription", { appName: APP.name, domain })}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Block className="space-y-4">
          <BlockHeader
            icon={<ShieldCheck />}
            title={t("publicBlockTitle")}
            description={t("publicBlockDescription")}
          />
          <InnerBlock>
            <p className="max-w-prose text-sm text-muted-foreground">
              {t("publicBody")}
            </p>
          </InnerBlock>
        </Block>

        <Block className="space-y-4">
          <BlockHeader
            icon={<Lock />}
            title={t("accountsBlockTitle")}
            description={t("accountsBlockDescription")}
          />
          <div className="space-y-3">
            <InnerBlock className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                {t("accountsDataTitle")}
              </h3>
              <p className="max-w-prose text-sm text-muted-foreground">
                {t("accountsDataBody")}
              </p>
            </InnerBlock>
            <InnerBlock className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                {t("accountsRightsTitle")}
              </h3>
              <p className="max-w-prose text-sm text-muted-foreground">
                {t("accountsRightsBody")}
              </p>
            </InnerBlock>
          </div>
        </Block>
      </div>
    </div>
  );
}
