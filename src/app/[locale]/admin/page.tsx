import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AdminTabs } from "@/components/admin/admin-tabs";
import {
  listAdminDocuments,
  listAdminRemovalRequests,
  listAdminSources,
} from "@/server/admin/admin.service";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return {
    title: t("pageTitle"),
    description: t("pageDescription"),
    // Pantalla privada: nunca indexable por buscadores (PLANTILLA.md punto 8).
    robots: { index: false, follow: false },
  };
}

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    notFound();
  }

  const [t, documents, sources, removals] = await Promise.all([
    getTranslations("admin"),
    listAdminDocuments(),
    listAdminSources(),
    listAdminRemovalRequests(),
  ]);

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
        <AdminTabs
          initialDocuments={documents}
          initialSources={sources}
          initialRemovals={removals}
        />
      </Suspense>
    </div>
  );
}
