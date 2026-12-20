import type { Metadata } from "next";
import { HeartHandshake, Landmark } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { APP, getAppDomain } from "@/config/app";
import { Link } from "@/config/routing";
import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription", { appName: APP.name }),
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const domain = getAppDomain();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          {t("pageTitle")}
        </h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          {t("pageDescription", { appName: APP.name })}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Block className="space-y-4">
          <BlockHeader
            icon={<Landmark />}
            title={t("missionTitle")}
            description={t("missionDescription")}
          />

          <div className="space-y-3">
            <InnerBlock className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                {t("principleIndependentTitle")}
              </h3>
              <p className="max-w-prose text-sm text-muted-foreground">
                {t("principleIndependentBody", { appName: APP.name })}
              </p>
            </InnerBlock>

            <InnerBlock className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                {t("principleNoPdfTitle")}
              </h3>
              <p className="max-w-prose text-sm text-muted-foreground">
                {t("principleNoPdfBody")}
              </p>
            </InnerBlock>
          </div>
        </Block>

        <Block id="suport" className="space-y-4">
          <BlockHeader
            icon={<HeartHandshake />}
            title={t("supportTitle")}
            description={t("supportDescription")}
          />

          <InnerBlock className="space-y-4">
            <p className="max-w-prose text-sm text-muted-foreground">
              {t("supportBody", { domain })}
            </p>
            <div className="flex justify-end">
              <Button variant="outline" asChild>
                <Link href="/retirada">{t("supportAction")}</Link>
              </Button>
            </div>
          </InnerBlock>
        </Block>
      </div>
    </div>
  );
}
