"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Block, BlockHeader, InnerBlock } from "@/components/ui/block";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { removalRequestSchema } from "@/lib/removal-schema";

interface FieldErrors {
  reference?: string;
  reason?: string;
  email?: string;
}

function createClientRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function RemovalForm({
  initialReference = "",
  initialExpedient = "",
  className,
}: {
  initialReference?: string;
  initialExpedient?: string;
  className?: string;
}) {
  const t = useTranslations("removal");
  const [reference, setReference] = useState(initialReference);
  const [expedient, setExpedient] = useState(initialExpedient);
  const [reason, setReason] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [clientRequestId, setClientRequestId] = useState(createClientRequestId);

  function handleReset() {
    setReference("");
    setExpedient("");
    setReason("");
    setEmail("");
    setErrors({});
    setClientRequestId(createClientRequestId());
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const parsed = removalRequestSchema.safeParse({
      reference,
      expedient,
      reason,
      email,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "reference") nextErrors.reference = t("errorUrl");
        if (field === "reason") nextErrors.reason = t("errorReason");
        if (field === "email") nextErrors.email = t("errorEmail");
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/removal-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          clientRequestId,
        }),
      });

      if (!response.ok) {
        toast.error(t("submitError"));
        return;
      }

      toast.success(t("submitSuccess"));
      handleReset();
    } catch {
      toast.error(t("submitError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Block className={cn("space-y-4", className)}>
      <BlockHeader
        icon={<Mail />}
        title={t("formTitle")}
        description={t("formDescription")}
      />

      <InnerBlock>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="removal-reference"
              className="block text-xs font-bold uppercase text-muted-foreground"
            >
              {t("urlLabel")}
            </label>
            <Input
              id="removal-reference"
              name="reference"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder={t("urlPlaceholder")}
              aria-invalid={Boolean(errors.reference)}
            />
            {errors.reference && (
              <p role="alert" className="text-xs text-danger">
                {errors.reference}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="removal-expedient"
              className="block text-xs font-bold uppercase text-muted-foreground"
            >
              {t("expedientLabel")}
            </label>
            {/* Código corto: w-40 como mucho según INPUTS.md */}
            <Input
              id="removal-expedient"
              name="expedient"
              value={expedient}
              onChange={(event) => setExpedient(event.target.value)}
              placeholder={t("expedientPlaceholder")}
              className="w-40 font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="removal-reason"
              className="block text-xs font-bold uppercase text-muted-foreground"
            >
              {t("reasonLabel")}
            </label>
            <textarea
              id="removal-reason"
              name="reason"
              rows={4}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t("reasonPlaceholder")}
              aria-invalid={Boolean(errors.reason)}
              className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-base text-foreground ring-offset-background transition-colors duration-150 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
            />
            {errors.reason && (
              <p role="alert" className="text-xs text-danger">
                {errors.reason}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="removal-email"
              className="block text-xs font-bold uppercase text-muted-foreground"
            >
              {t("emailLabel")}
            </label>
            <Input
              id="removal-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("emailPlaceholder")}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && (
              <p role="alert" className="text-xs text-danger">
                {errors.email}
              </p>
            )}
          </div>

          {/* Botones siempre a la derecha y al tamaño de su texto (BOTONES.md) */}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={handleReset}
            >
              {t("reset")}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? t("submitting") : t("submit")}
            </Button>
          </div>
        </form>
      </InnerBlock>
    </Block>
  );
}
