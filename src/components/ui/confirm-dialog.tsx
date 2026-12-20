"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Ventana para confirmar una acción delicada: icono, título y explicación arriba, el detalle
 * (`children`) en medio y los botones abajo, separados y a la derecha.
 */
export function ConfirmDialog({
  open,
  icon,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel,
  closeLabel,
  destructive = false,
  confirmDisabled = false,
  asForm = false,
  wide = false,
  noAutoFocus = false,
  closeOnBack = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  icon?: React.ReactNode;
  title: string;
  description?: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel: string;
  closeLabel?: string;
  destructive?: boolean;
  confirmDisabled?: boolean;
  asForm?: boolean;
  wide?: boolean;
  noAutoFocus?: boolean;
  closeOnBack?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
}) {
  const Body = asForm ? "form" : "div";
  return (
    <Dialog
      open={open}
      closeOnBack={closeOnBack}
      onOpenChange={(next) => !next && onCancel()}
    >
      <DialogContent
        closeLabel={closeLabel ?? cancelLabel}
        className={`flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 ${wide ? "max-w-2xl" : "max-w-md"}`}
        onOpenAutoFocus={noAutoFocus ? (e) => e.preventDefault() : undefined}
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <Body
          className="contents"
          onSubmit={
            asForm
              ? (e: React.FormEvent) => {
                  e.preventDefault();
                  if (!confirmDisabled) onConfirm?.();
                }
              : undefined
          }
        >
          <DialogHeader
            className={`flex-row gap-4 space-y-0 p-6 pb-4 pr-12 text-left ${description ? "items-start" : "items-center"}`}
          >
            {icon && (
              <span
                aria-hidden
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-muted/30 ${
                  destructive ? "text-danger" : "text-foreground"
                }`}
              >
                {icon}
              </span>
            )}
            <div className="min-w-0 space-y-1.5">
              <DialogTitle className="text-lg leading-snug">{title}</DialogTitle>
              {description && (
                <DialogDescription className="leading-relaxed">
                  {description}
                </DialogDescription>
              )}
            </div>
          </DialogHeader>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-6 pt-1">
            {children && <div className="space-y-4">{children}</div>}
            <DialogFooter className={children ? "pt-6" : undefined}>
              <Button
                type="button"
                variant="outline"
                autoFocus={!asForm}
                onClick={onCancel}
              >
                {cancelLabel}
              </Button>
              {confirmLabel && (
                <Button
                  type={asForm ? "submit" : "button"}
                  variant={destructive ? "destructive" : "default"}
                  disabled={confirmDisabled}
                  onClick={asForm ? undefined : onConfirm}
                >
                  {confirmLabel}
                </Button>
              )}
            </DialogFooter>
          </div>
        </Body>
      </DialogContent>
    </Dialog>
  );
}
