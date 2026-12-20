"use client";

import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/config/routing";
import { Button } from "@/components/ui/button";

export default function LocaleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tCommon = useTranslations("common");

  return (
    <section className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center shadow-sm">
      <span
        aria-hidden
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-danger/10 text-danger"
      >
        <AlertTriangle className="size-6" />
      </span>
      <h1 className="text-xl font-bold tracking-tight text-foreground">
        {tErrors("genericTitle")}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {tErrors("genericDescription")}
      </p>
      <div className="mt-6 flex w-full flex-wrap justify-end gap-2">
        <Button variant="outline" asChild>
          <Link href="/">{tCommon("backHome")}</Link>
        </Button>
        <Button type="button" onClick={reset}>
          {tCommon("retry")}
        </Button>
      </div>
    </section>
  );
}
