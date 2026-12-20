"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/config/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function QuickSearchForm() {
  const t = useTranslations("overview");
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = query.trim();
    router.push(
      cleaned ? `/documents?q=${encodeURIComponent(cleaned)}` : "/documents",
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
          className="pl-9"
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" variant="outline">
          {t("searchSubmit")}
        </Button>
      </div>
    </form>
  );
}
