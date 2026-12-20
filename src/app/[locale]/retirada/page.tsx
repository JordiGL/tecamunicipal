import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Block, BlockHeader } from "@/components/ui/block";
import { RemovalForm } from "@/components/removal/removal-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "removal" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
  };
}

export default async function RemovalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("removal");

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

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RemovalForm />

        <Block>
          <BlockHeader
            icon={<ShieldAlert />}
            title={t("criteriaTitle")}
            description={t("criteriaDescription")}
          />
        </Block>
      </div>
    </div>
  );
}
