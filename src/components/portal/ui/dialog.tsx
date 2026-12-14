/* نوافذ البوابة — Radix (وصول كامل بلوحة المفاتيح وحبس التركيز) بتصميم قامات ودعم RTL */
import * as AlertPrimitive from "@radix-ui/react-alert-dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PButton } from "./kit";

export function PortalDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
  dirty,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode | undefined;
  children: ReactNode;
  footer?: ReactNode | undefined;
  size?: "sm" | "md" | "lg" | "xl" | undefined;
  /** تغييرات غير محفوظة: يطلب تأكيدًا قبل الإغلاق */
  dirty?: boolean | undefined;
}) {
  const [confirmClose, setConfirmClose] = useState(false);
  const request = (next: boolean) => {
    if (!next && dirty) setConfirmClose(true);
    else onOpenChange(next);
  };
  return (
    <>
      <DialogPrimitive.Root open={open} onOpenChange={request}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-[rgba(14,34,38,0.45)] backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content
            dir="rtl"
            className={cn(
              "fixed z-[61] flex max-h-[92dvh] w-full flex-col overflow-hidden border border-white/70 bg-[#f4f7f5] shadow-[0_28px_70px_rgba(17,51,53,0.25)] outline-none",
              // الجوال: لوح سفلي · الشاشات الأكبر: نافذة وسطية
              "inset-x-0 bottom-0 rounded-t-[1.75rem] data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
              "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[1.6rem] sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=open]:zoom-in-95 sm:data-[state=closed]:zoom-out-95",
              { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-3xl", xl: "sm:max-w-5xl" }[
                size
              ],
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--qp-line)] px-5 pb-4 pt-5 sm:px-6">
              <div className="min-w-0">
                <DialogPrimitive.Title className="text-[17px] font-semibold leading-7 text-foreground">
                  {title}
                </DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-1 text-[13px] leading-6 text-muted-foreground">
                    {description}
                  </DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">
                    {typeof title === "string" ? title : "نافذة"}
                  </DialogPrimitive.Description>
                )}
              </div>
              <DialogPrimitive.Close
                className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--qp-line)] bg-white text-muted-foreground transition-all hover:rotate-3 hover:text-foreground"
                aria-label="إغلاق"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--qp-line)] bg-white/40 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                {footer}
              </div>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="تجاهل التغييرات؟"
        description="لديك تغييرات لم تُحفظ بعد. هل تريد الإغلاق دون حفظها؟"
        confirmLabel="تجاهل وإغلاق"
        cancelLabel="متابعة التعديل"
        tone="danger"
        onConfirm={() => {
          setConfirmClose(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  tone = "primary",
  loading,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: ReactNode | undefined;
  confirmLabel?: string | undefined;
  cancelLabel?: string | undefined;
  tone?: "primary" | "danger" | undefined;
  loading?: boolean | undefined;
  onConfirm: () => void;
  children?: ReactNode | undefined;
}) {
  return (
    <AlertPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertPrimitive.Portal>
        <AlertPrimitive.Overlay className="fixed inset-0 z-[70] bg-[rgba(14,34,38,0.45)] backdrop-blur-[3px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertPrimitive.Content
          dir="rtl"
          className="fixed left-1/2 top-1/2 z-[71] w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-[1.5rem] border border-white/70 bg-[#f4f7f5] p-6 shadow-[0_28px_70px_rgba(17,51,53,0.28)] data-[state=open]:animate-in data-[state=open]:zoom-in-95 data-[state=open]:fade-in-0"
        >
          <AlertPrimitive.Title className="text-[17px] font-semibold text-foreground">
            {title}
          </AlertPrimitive.Title>
          {description ? (
            <AlertPrimitive.Description className="mt-2 text-sm leading-7 text-muted-foreground">
              {description}
            </AlertPrimitive.Description>
          ) : (
            <AlertPrimitive.Description className="sr-only">{title}</AlertPrimitive.Description>
          )}
          {children}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <AlertPrimitive.Cancel asChild>
              <PButton variant="secondary">{cancelLabel}</PButton>
            </AlertPrimitive.Cancel>
            <PButton
              variant={tone === "danger" ? "danger" : "primary"}
              loading={loading}
              onClick={(e) => {
                e.preventDefault();
                onConfirm();
              }}
            >
              {confirmLabel}
            </PButton>
          </div>
        </AlertPrimitive.Content>
      </AlertPrimitive.Portal>
    </AlertPrimitive.Root>
  );
}
