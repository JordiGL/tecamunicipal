import { cn } from "@/lib/utils";

/** La forma de todas las etiquetas y contadores: nunca rounded-full (ver BADGES.md). */
const SHAPE =
  "inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-bold";

const TONES = {
  /** Contadores. */
  primary: "border-primary/20 bg-primary/10 text-foreground",
  /** Datos que acompañan: contexto, categoría, tipo de documento. */
  neutral: "border-border bg-muted text-muted-foreground",
  /** Estados con significado (acompañados siempre de texto o icono). */
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-danger/30 bg-danger/10 text-danger",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.ComponentProps<"span"> & { tone?: keyof typeof TONES }) {
  return <span className={cn(SHAPE, TONES[tone], className)} {...props} />;
}
