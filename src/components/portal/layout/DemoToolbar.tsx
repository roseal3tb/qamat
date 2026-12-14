/* أدوات العرض التجريبي — تبديل الأدوار وإعادة البيانات (بيئة التطوير فقط) */
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FlaskConical, RotateCcw, UserCog, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { demoToolsEnabled } from "@/lib/portal/config";
import { ROLE_LABEL } from "@/lib/portal/constants";
import { errorMessage } from "@/lib/portal/errors";
import { services } from "@/lib/portal/services";
import { useMe } from "@/lib/portal/session";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "../ui/dialog";
import { PButton } from "../ui/kit";

export function DemoToolbar() {
  if (!demoToolsEnabled) return null;
  return <Toolbar />;
}

function Toolbar() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const accounts = useQuery({
    queryKey: ["portal-demo-accounts"],
    queryFn: () => services.auth.demoAccounts(),
  });

  const switchTo = async (email: string) => {
    setBusy(email);
    try {
      await services.auth.signInDemo(email);
      qc.removeQueries({ queryKey: ["portal"] });
      setOpen(false);
      void navigate({ to: "/portal" });
      toast.success("تم التبديل");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  const reset = async () => {
    setBusy("reset");
    try {
      await services.settings.resetDemo();
      setConfirm(false);
      setOpen(false);
      toast.success("أُعيدت البيانات التجريبية لحالتها الأولى");
      await services.auth.signInDemo(me.email).catch(() => services.auth.signOut());
      qc.removeQueries({ queryKey: ["portal"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="qp-no-print fixed bottom-[calc(5.9rem+env(safe-area-inset-bottom))] end-3 z-50 lg:bottom-5 lg:end-5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className="grid size-11 place-items-center rounded-full border border-[rgba(168,141,104,0.45)] bg-[#fbf8f1] text-accent-strong shadow-[0_10px_26px_rgba(20,48,46,0.16)] transition-transform hover:-translate-y-0.5"
          aria-label="أدوات العرض التجريبي: تبديل الأدوار وإعادة البيانات"
          title="أدوات العرض التجريبي"
        >
          {open ? <X className="size-[18px]" /> : <FlaskConical className="size-[18px]" />}
        </PopoverTrigger>
        <PopoverContent
          dir="rtl"
          side="top"
          align="end"
          sideOffset={10}
          className="w-[min(92vw,340px)] rounded-2xl border-[var(--qp-line)] bg-[#f8faf9] p-3"
        >
          <p className="px-1 text-[13px] font-semibold">أدوات العرض التجريبي</p>
          <p className="mb-3 px-1 text-[11.5px] leading-5 text-muted-foreground">
            تظهر في بيئة التطوير فقط. الصلاحيات هنا محاكاة في الواجهة، والتحقق الفعلي مكانه الخادم.
          </p>
          <ul className="flex flex-col gap-1">
            {(accounts.data ?? []).map((a) => {
              const current = a.email === me.email;
              return (
                <li key={a.email}>
                  <button
                    type="button"
                    disabled={current || !!busy}
                    onClick={() => void switchTo(a.email)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors disabled:cursor-default",
                      current ? "bg-[var(--qp-teal-soft)]" : "hover:bg-white",
                    )}
                  >
                    <span className="grid size-8 place-items-center rounded-lg bg-white text-primary">
                      <UserCog className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block text-[13px]">
                        {ROLE_LABEL[a.role]}
                        {current && (
                          <span className="ms-1.5 text-[11px] font-normal text-accent-strong">
                            (الحالي)
                          </span>
                        )}
                      </b>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {a.hint}
                      </span>
                    </span>
                    {busy === a.email && (
                      <span className="size-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 border-t border-[var(--qp-line)] pt-3">
            <PButton
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              className="w-full"
              onClick={() => setConfirm(true)}
            >
              إعادة تعيين البيانات التجريبية
            </PButton>
          </div>
        </PopoverContent>
      </Popover>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="إعادة تعيين البيانات التجريبية؟"
        description="ستُحذف كل التغييرات التي أجريتها في البوابة (المهام، الأعضاء، الإعلانات…) وتعود البيانات لحالتها الأولى."
        confirmLabel="إعادة التعيين"
        tone="danger"
        loading={busy === "reset"}
        onConfirm={() => void reset()}
      />
    </div>
  );
}
