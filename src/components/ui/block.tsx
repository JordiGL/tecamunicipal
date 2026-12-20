import * as React from "react";
import { cn } from "@/lib/utils";

/** Nivel 1 de BLOQUES.md: bloque exterior sin fondo propio. */
export function Block({
  className,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("rounded-2xl border border-border p-4", className)}
      {...props}
    />
  );
}

/** Nivel 2 de BLOQUES.md: bloque interior con fondo suave. No hay tercer nivel. */
export function InnerBlock({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-muted/30 px-4 py-3",
        className,
      )}
      {...props}
    />
  );
}

/** Cabecera estándar de un bloque: icono en recuadro suave, título y explicación breve. */
export function BlockHeader({
  icon,
  title,
  description,
  as = "h2",
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  const Heading = as;
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <span
        aria-hidden
        className="flex shrink-0 items-center justify-center rounded-lg bg-primary/10 p-2 text-primary [&_svg]:size-[18px]"
      >
        {icon}
      </span>
      <div className="min-w-0 space-y-0.5">
        <Heading className="font-semibold text-foreground">{title}</Heading>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}
