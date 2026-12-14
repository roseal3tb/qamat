/* مكونات لوحة التحكم المشتركة: الرأس، الجدول المتجاوب، التصدير */
import { Download, FileJson, FileSpreadsheet, ShieldHalf } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { errorMessage } from "@/lib/portal/errors";
import { downloadCSV, downloadJSON, stamp, toCSV } from "@/lib/portal/files";
import { scopeOf } from "@/lib/portal/permissions";
import { useDirectory } from "@/lib/portal/queries";
import { services, type ExportEntity } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import { cn } from "@/lib/utils";
import { Chip, PButton, PageHeader } from "../ui/kit";

export function AdminHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode | undefined;
  actions?: ReactNode | undefined;
}) {
  const { me } = usePerms();
  const { dir } = useDirectory();
  const org = scopeOf(me.role) === "org";
  return (
    <PageHeader
      eyebrow="لوحة التحكم"
      title={title}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          {subtitle}
          <Chip tone={org ? "navy" : "teal"} icon={ShieldHalf}>
            {org
              ? "النطاق: المبادرة كاملة"
              : `النطاق: ${dir?.department(me.departmentId)?.name ?? "إدارتك"}`}
          </Chip>
        </span>
      }
      actions={actions}
    />
  );
}

export type Col<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  className?: string | undefined;
  /** يُخفى في بطاقات الجوال */
  desktopOnly?: boolean | undefined;
};

/** جدول على الشاشات الكبيرة، وبطاقات على الجوال */
export function ResponsiveTable<T>({
  rows,
  cols,
  rowKey,
  mobileTitle,
  actions,
  empty,
  caption,
}: {
  rows: T[];
  cols: Col<T>[];
  rowKey: (r: T) => string;
  mobileTitle: (r: T) => ReactNode;
  actions?: ((r: T) => ReactNode) | undefined;
  empty?: ReactNode | undefined;
  caption: string;
}) {
  if (!rows.length) return <>{empty}</>;
  return (
    <>
      <div className="qp-card hidden overflow-hidden p-0 md:block">
        <div className="qp-scroll-x">
          <table className="w-full text-[13px]">
            <caption className="sr-only">{caption}</caption>
            <thead className="bg-white/45 text-xs text-muted-foreground">
              <tr>
                {cols.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={cn(
                      "px-4 py-3 text-start font-medium whitespace-nowrap",
                      c.className,
                    )}
                  >
                    {c.label}
                  </th>
                ))}
                {actions && (
                  <th scope="col" className="px-4 py-3 text-end font-medium">
                    <span className="sr-only">إجراءات</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={rowKey(r)}
                  className="border-t border-[var(--qp-line)] transition-colors hover:bg-white/50"
                >
                  {cols.map((c) => (
                    <td key={c.key} className={cn("px-4 py-3 align-middle", c.className)}>
                      {c.render(r)}
                    </td>
                  ))}
                  {actions && (
                    <td className="px-3 py-2 text-end whitespace-nowrap">{actions(r)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ul className="flex flex-col gap-3 md:hidden" aria-label={caption}>
        {rows.map((r) => (
          <li key={rowKey(r)} className="qp-card p-4">
            <div className="mb-2.5">{mobileTitle(r)}</div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[12.5px]">
              {cols
                .filter((c) => !c.desktopOnly)
                .map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[11px] text-muted-foreground">{c.label}</dt>
                    <dd className="mt-0.5 truncate">{c.render(r)}</dd>
                  </div>
                ))}
            </dl>
            {actions && (
              <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-[var(--qp-line)] pt-3">
                {actions(r)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** تصدير بيانات من الخدمة بصيغة CSV أو JSON */
export function ExportMenu({
  entity,
  label = "تصدير",
}: {
  entity: ExportEntity;
  label?: string | undefined;
}) {
  const { can } = usePerms();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  if (!can("data.export")) return null;
  const run = async (format: "csv" | "json") => {
    setBusy(true);
    try {
      const rows = await services.reports.dataset(entity);
      const name = `qamat-${entity}-${stamp()}`;
      if (format === "json") downloadJSON(`${name}.json`, rows);
      else {
        const keys = Object.keys(rows[0] ?? {});
        downloadCSV(
          `${name}.csv`,
          toCSV(
            rows,
            keys.map((k) => ({
              key: k,
              label: k,
              value: (r: Record<string, unknown>) =>
                r[k] === null || r[k] === undefined ? "" : String(r[k]),
            })),
          ),
        );
      }
      toast.success(`صُدّر ${rows.length} سجل`);
      setOpen(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <PButton variant="secondary" icon={Download} loading={busy}>
          {label}
        </PButton>
      </PopoverTrigger>
      <PopoverContent
        dir="rtl"
        align="end"
        className="w-52 rounded-2xl border-[var(--qp-line)] bg-[#f6f9f7] p-1.5"
      >
        <button
          type="button"
          onClick={() => void run("csv")}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] hover:bg-white"
        >
          <FileSpreadsheet className="size-4 text-primary" /> ملف CSV (Excel)
        </button>
        <button
          type="button"
          onClick={() => void run("json")}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] hover:bg-white"
        >
          <FileJson className="size-4 text-accent-strong" /> ملف JSON
        </button>
      </PopoverContent>
    </Popover>
  );
}
