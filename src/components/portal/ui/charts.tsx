/* =========================================================================
   الرسوم البيانية — علامات رفيعة، محور واحد، تلميح عند المرور، وعرض جدولي
   لكل رسم (إمكانية الوصول). الألوان من لوحة مُتحقَّق منها (constants.ts).
   ========================================================================= */
import { useReducedMotion } from "framer-motion";
import { BarChart3, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { CHART_PRIMARY } from "@/lib/portal/constants";
import { cn } from "@/lib/utils";
import { fmt } from "./kit";

const AXIS = { fontSize: 11, fill: "#5b6d6b", fontFamily: "IBM Plex Sans Arabic, sans-serif" };

/** إطار الرسم: عنوان + تبديل بين الرسم والجدول */
export function ChartFrame({
  title,
  description,
  columns,
  rows,
  children,
  action,
  className,
}: {
  title: string;
  description?: ReactNode | undefined;
  columns: string[];
  rows: (string | number)[][];
  children: ReactNode;
  action?: ReactNode | undefined;
  className?: string | undefined;
}) {
  const [table, setTable] = useState(false);
  return (
    <section className={cn("qp-card qp-density-pad p-5 sm:p-6", className)} aria-label={title}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {action}
          <button
            type="button"
            onClick={() => setTable((t) => !t)}
            aria-pressed={table}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--qp-line)] bg-white/60 px-3 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {table ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />}
            {table ? "الرسم" : "جدول"}
          </button>
        </div>
      </div>
      {table ? (
        <div className="qp-scroll-x">
          <table className="w-full min-w-[18rem] text-sm">
            <thead>
              <tr className="border-b border-[var(--qp-line)] text-muted-foreground">
                {columns.map((c) => (
                  <th key={c} scope="col" className="px-2 py-2 text-start text-xs font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-[var(--qp-line)] last:border-0">
                  {r.map((v, j) => (
                    <td key={j} className="px-2 py-2 tabular-nums">
                      {typeof v === "number" ? fmt(v) : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
  unit,
}: TooltipProps<number, string> & { unit: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      dir="rtl"
      className="rounded-xl border border-[var(--qp-line)] bg-white px-3 py-2 text-xs shadow-[0_10px_30px_rgba(20,48,46,0.12)]"
    >
      <div className="mb-1 font-semibold text-foreground">{label}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden />
          <span className="text-foreground tabular-nums">{fmt(Number(p.value ?? 0))}</span> {unit}
        </div>
      ))}
    </div>
  );
}

/** أعمدة شهرية لسلسلة واحدة — الأحدث على اليسار (اتجاه القراءة العربي) */
export function MonthlyBars<T extends { label: string }>({
  data,
  dataKey,
  unit,
  color = CHART_PRIMARY,
  height = 220,
}: {
  data: T[];
  dataKey: keyof T & string;
  unit: string;
  color?: string | undefined;
  height?: number | undefined;
}) {
  const reduce = useReducedMotion();
  return (
    <div style={{ height }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
          barCategoryGap="32%"
        >
          <CartesianGrid vertical={false} stroke="rgba(20,48,46,0.07)" />
          <XAxis
            dataKey="label"
            reversed
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis
            orientation="right"
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            width={36}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(25,71,76,0.05)" }}
            content={<ChartTooltip unit={unit} />}
          />
          <Bar
            dataKey={dataKey}
            fill={color}
            radius={[4, 4, 0, 0]}
            maxBarSize={34}
            isAnimationActive={!reduce}
            animationDuration={700}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** مسار الترتيب الشهري — المركز الأول في الأعلى */
export function RankLine({
  data,
  height = 200,
}: {
  data: { label: string; rank: number | null }[];
  height?: number | undefined;
}) {
  const max = Math.max(3, ...data.map((d) => d.rank ?? 0));
  const reduce = useReducedMotion();
  return (
    <div style={{ height }} dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(20,48,46,0.07)" />
          <XAxis
            dataKey="label"
            reversed
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis
            orientation="right"
            reversed
            domain={[1, max]}
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            width={30}
            allowDecimals={false}
          />
          <Tooltip content={<ChartTooltip unit="(المركز)" />} />
          <Line
            type="monotone"
            dataKey="rank"
            stroke={CHART_PRIMARY}
            strokeWidth={2}
            connectNulls
            isAnimationActive={!reduce}
            dot={{ r: 4, fill: "#eef3f1", stroke: CHART_PRIMARY, strokeWidth: 2 }}
            activeDot={{ r: 5, fill: CHART_PRIMARY, stroke: "#eef3f1", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** مقارنة فئات بأشرطة أفقية — كل شريط بعنوانه وقيمته (لا يعتمد على اللون وحده) */
export function HBarList({
  items,
  unit,
  max,
}: {
  items: { key: string; label: string; value: number; color: string; hint?: string | undefined }[];
  unit: string;
  max?: number | undefined;
}) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-3">
      {items.map((i) => (
        <li key={i.key} className="group" title={`${i.label}: ${fmt(i.value)} ${unit}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: i.color }}
                aria-hidden
              />
              <span className="truncate">{i.label}</span>
            </span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              <b className="font-semibold text-foreground">{fmt(i.value)}</b> {unit}
              {i.hint && <span className="ms-1.5 text-[11px]">{i.hint}</span>}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[rgba(20,48,46,0.06)]">
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-out group-hover:brightness-110"
              style={{ width: `${(i.value / top) * 100}%`, background: i.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
