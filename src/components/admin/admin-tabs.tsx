"use client";

import { useSearchParams } from "next/navigation";
import { FileText, Globe, ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/config/routing";
import { AdminDocumentsPanel } from "@/components/admin/admin-documents-panel";
import { AdminRemovalsPanel } from "@/components/admin/admin-removals-panel";
import { AdminSourcesPanel } from "@/components/admin/admin-sources-panel";
import { cn } from "@/lib/utils";
import type {
  AdminDocumentDto,
  AdminRemovalDto,
  AdminSourceDto,
} from "@/server/admin/admin.service";

type AdminTab = "documents" | "fonts" | "retirades";

const TABS: {
  id: AdminTab;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "documents", icon: FileText },
  { id: "fonts", icon: Globe },
  { id: "retirades", icon: ShieldAlert },
];

function isAdminTab(value: string | null): value is AdminTab {
  return TABS.some((tab) => tab.id === value);
}

export function AdminTabs({
  initialDocuments,
  initialSources,
  initialRemovals,
}: {
  initialDocuments: AdminDocumentDto[];
  initialSources: AdminSourceDto[];
  initialRemovals: AdminRemovalDto[];
}) {
  const t = useTranslations("admin");
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: AdminTab = isAdminTab(rawTab) ? rawTab : "documents";

  function selectTab(next: AdminTab) {
    router.replace(next === "documents" ? "/admin" : `/admin?tab=${next}`);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border p-4">
        <div
          role="tablist"
          aria-label={t("tabsLabel")}
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border bg-muted p-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`admin-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`admin-panel-${tab.id}`}
                onClick={() => selectTab(tab.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "bg-segment font-semibold text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span>{t(`tabs.${tab.id}`)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`admin-panel-${activeTab}`}
        aria-labelledby={`admin-tab-${activeTab}`}
        className="p-4 md:p-6"
      >
        {activeTab === "documents" && (
          <AdminDocumentsPanel
            initialDocuments={initialDocuments}
            sources={initialSources}
          />
        )}
        {activeTab === "fonts" && (
          <AdminSourcesPanel initialSources={initialSources} />
        )}
        {activeTab === "retirades" && (
          <AdminRemovalsPanel initialRemovals={initialRemovals} />
        )}
      </div>
    </section>
  );
}
