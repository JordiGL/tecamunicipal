import { FileQuestion } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/config/routing";
import { Button } from "@/components/ui/button";

export default function LocaleNotFound() {
  const tErrors = useTranslations("errors");
  const tCommon = useTranslations("common");

  return (
    <section className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center shadow-sm">
      <span
        aria-hidden
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary"
      >
        <FileQuestion className="size-6" />
      </span>
      <h1 className="text-xl font-bold tracking-tight text-foreground">
        {tErrors("notFoundTitle")}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {tErrors("notFoundDescription")}
      </p>
      <div className="mt-6 flex w-full justify-end">
        <Button asChild>
          <Link href="/">{tCommon("backHome")}</Link>
        </Button>
      </div>
    </section>
  );
}
