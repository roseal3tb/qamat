/* التقارير — أداء الإدارات والأعضاء والملخص الشهري، مع التصدير والطباعة */
import { Building2, FileJson, FileSpreadsheet, Printer, TrendingUp, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { CHART_COLORS, MEMBERSHIP_LABEL, ROLE_LABEL } from "@/lib/portal/constants";
import { currentMonth, monthLabel } from "@/lib/portal/dates";
import { downloadCSV, downloadJSON, stamp, toCSV, type Column } from "@/lib/portal/files";
import { useBoardMonths, useDirectory, useMemberReport, useOverview } from "@/lib/portal/queries";
import type { MemberReportRow } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import { ChartFrame, HBarList, MonthlyBars } from "../ui/charts";
import {
  Card,
  ErrorState,
  PButton,
  Pagination,
  SearchField,
  Segmented,
  Select,
  Skeleton,
  fmt,
  usePaged,
} from "../ui/kit";
import { AdminHeader } from "./shared";

type Tab = "departments" | "members" | "trend";
type Sort = "points" | "hours" | "completed" | "overdue" | "rate";

export function AdminReportsPage() {
  const { can } = usePerms();
  const [month, setMonth] = useState(currentMonth());
  const [tab, setTab] = useState<Tab>("departments");
  const months = useBoardMonths();
  const overview = useOverview(month);
  const members = useMemberReport(month, tab === "members");
  const { dir } = useDirectory();

  const exportRows = (rows: Record<string, unknown>[], name: string, format: "csv" | "json") => {
    const file = `qamat-report-${name}-${month}-${stamp()}`;
    if (format === "json") return downloadJSON(`${file}.json`, rows);
    const keys = Object.keys(rows[0] ?? {});
    downloadCSV(
      `${file}.csv`,
      toCSV(
        rows,
        keys.map((k) => ({
          key: k,
          label: k,
          value: (r: Record<string, unknown>) => String(r[k] ?? ""),
        })),
      ),
    );
  };

  const deptRows = (overview.data?.byDepartment ?? []).map((d) => ({
    الإدارة: d.name,
    الأعضاء: d.members,
    النشطون: d.activeMembers,
    المهام_النشطة: d.activeTasks,
    المكتملة: d.completedTasks,
    المتأخرة: d.overdueTasks,
    للمراجعة: d.inReview,
    نسبة_الإنجاز: d.completionRate,
    الساعات: d.hours,
    النقاط: d.points,
  }));

  return (
    <div>
      <AdminHeader
        title="التقارير"
        subtitle={`تقارير ${monthLabel(month)} — الساعات والنقاط للشهر المختار، والمهام بحالتها الحالية.`}
        actions={
          <>
            <Select
              label="الشهر"
              value={month}
              onChange={setMonth}
              className="w-44"
              options={(months.data ?? [month]).map((k) => ({ value: k, label: monthLabel(k) }))}
            />
            <PButton
              variant="secondary"
              icon={Printer}
              onClick={() => window.print()}
              className="qp-no-print"
            >
              طباعة
            </PButton>
          </>
        }
      />
      <Segmented
        id="reports-tab"
        label="التقرير"
        className="qp-no-print mb-5"
        value={tab}
        onChange={setTab}
        options={[
          { value: "departments", label: "أداء الإدارات", icon: Building2 },
          { value: "members", label: "أداء الأعضاء", icon: Users },
          { value: "trend", label: "الملخص الشهري", icon: TrendingUp },
        ]}
      />

      {overview.isError ? (
        <ErrorState onRetry={() => void overview.refetch()} />
      ) : !overview.data || !dir ? (
        <Skeleton className="h-96" />
      ) : tab === "departments" ? (
        <div className="flex flex-col gap-5">
          <ChartFrame
            title="نسبة إنجاز المهام لكل إدارة"
            columns={["الإدارة", "نسبة الإنجاز", "المكتملة", "المتأخرة"]}
            rows={overview.data.byDepartment.map((d) => [
              d.name,
              `${d.completionRate}%`,
              d.completedTasks,
              d.overdueTasks,
            ])}
            action={
              can("data.export") && (
                <ExportButtons onExport={(f) => exportRows(deptRows, "departments", f)} />
              )
            }
          >
            <HBarList
              unit="%"
              max={100}
              items={overview.data.byDepartment.map((d) => ({
                key: d.departmentId,
                label: d.name,
                value: d.completionRate,
                color:
                  CHART_COLORS[
                    Math.max(
                      0,
                      dir.departments.findIndex((x) => x.id === d.departmentId),
                    ) % CHART_COLORS.length
                  ]!,
              }))}
            />
          </ChartFrame>
          <Card className="overflow-hidden p-0">
            <div className="qp-scroll-x">
              <table className="w-full min-w-[46rem] text-[13px]">
                <caption className="sr-only">أداء الإدارات</caption>
                <thead className="bg-white/45 text-xs text-muted-foreground">
                  <tr>
                    {[
                      "الإدارة",
                      "الأعضاء",
                      "مهام نشطة",
                      "مكتملة",
                      "متأخرة",
                      "للمراجعة",
                      "الإنجاز",
                      "الساعات",
                      "النقاط",
                    ].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-start font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {overview.data.byDepartment.map((d) => (
                    <tr key={d.departmentId} className="border-t border-[var(--qp-line)]">
                      <td className="px-4 py-3 font-medium">{d.name}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {fmt(d.members)}{" "}
                        <span className="text-xs text-muted-foreground">
                          ({fmt(d.activeMembers)} نشط)
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums">{fmt(d.activeTasks)}</td>
                      <td className="px-4 py-3 tabular-nums">{fmt(d.completedTasks)}</td>
                      <td className="px-4 py-3 tabular-nums text-[var(--qp-danger)]">
                        {fmt(d.overdueTasks)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">{fmt(d.inReview)}</td>
                      <td className="px-4 py-3 tabular-nums">{d.completionRate}%</td>
                      <td className="px-4 py-3 tabular-nums">{fmt(d.hours)}</td>
                      <td className="px-4 py-3 tabular-nums font-semibold text-accent-strong">
                        {fmt(d.points)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : tab === "members" ? (
        <MembersReport
          rows={members.data}
          loading={members.isPending}
          dirName={(id) => dir.department(id)?.name ?? "قيادة المبادرة"}
          onExport={(rows, f) => exportRows(rows, "members", f)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartFrame
            title="النقاط المعتمدة"
            columns={["الشهر", "النقاط"]}
            rows={overview.data.monthly.map((m) => [m.label, m.points])}
          >
            <MonthlyBars data={overview.data.monthly} dataKey="points" unit="نقطة" />
          </ChartFrame>
          <ChartFrame
            title="الساعات المعتمدة"
            columns={["الشهر", "الساعات"]}
            rows={overview.data.monthly.map((m) => [m.label, m.hours])}
          >
            <MonthlyBars data={overview.data.monthly} dataKey="hours" unit="ساعة" color="#8a7150" />
          </ChartFrame>
          <ChartFrame
            title="المهام المعتمدة شهريًا"
            className="lg:col-span-2"
            columns={["الشهر", "المهام المعتمدة", "الساعات", "النقاط"]}
            rows={overview.data.monthly.map((m) => [m.label, m.completed, m.hours, m.points])}
            action={
              can("data.export") && (
                <ExportButtons
                  onExport={(f) =>
                    exportRows(
                      overview.data!.monthly.map((m) => ({
                        الشهر: m.month,
                        المهام_المعتمدة: m.completed,
                        الساعات: m.hours,
                        النقاط: m.points,
                      })),
                      "monthly",
                      f,
                    )
                  }
                />
              )
            }
          >
            <MonthlyBars
              data={overview.data.monthly}
              dataKey="completed"
              unit="مهمة"
              color="#1b264a"
            />
          </ChartFrame>
        </div>
      )}
    </div>
  );
}

function ExportButtons({ onExport }: { onExport: (f: "csv" | "json") => void }) {
  return (
    <span className="qp-no-print inline-flex gap-1">
      <PButton size="sm" variant="ghost" icon={FileSpreadsheet} onClick={() => onExport("csv")}>
        CSV
      </PButton>
      <PButton size="sm" variant="ghost" icon={FileJson} onClick={() => onExport("json")}>
        JSON
      </PButton>
    </span>
  );
}

function MembersReport({
  rows,
  loading,
  dirName,
  onExport,
}: {
  rows: MemberReportRow[] | undefined;
  loading: boolean;
  dirName: (id: string | null) => string;
  onExport: (rows: Record<string, unknown>[], f: "csv" | "json") => void;
}) {
  const { can } = usePerms();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("points");
  const list = useMemo(() => {
    const by: Record<Sort, (r: MemberReportRow) => number> = {
      points: (r) => r.points,
      hours: (r) => r.hours,
      completed: (r) => r.completed,
      overdue: (r) => r.overdue,
      rate: (r) => r.completionRate,
    };
    return (rows ?? [])
      .filter((r) => !q.trim() || r.fullName.includes(q.trim()))
      .sort((a, b) => by[sort](b) - by[sort](a));
  }, [rows, q, sort]);
  const paged = usePaged(list, 20, `${q}|${sort}`);
  const cols: Column<MemberReportRow>[] = [
    { key: "name", label: "العضو", value: (r) => r.fullName },
    { key: "dept", label: "الإدارة", value: (r) => dirName(r.departmentId) },
    { key: "role", label: "الدور", value: (r) => ROLE_LABEL[r.role] },
    { key: "status", label: "الحالة", value: (r) => MEMBERSHIP_LABEL[r.status] },
    { key: "assigned", label: "مسندة", value: (r) => r.assigned },
    { key: "completed", label: "مكتملة", value: (r) => r.completed },
    { key: "overdue", label: "متأخرة", value: (r) => r.overdue },
    { key: "rate", label: "الإنجاز %", value: (r) => r.completionRate },
    { key: "hours", label: "ساعات الشهر", value: (r) => r.hours },
    { key: "points", label: "نقاط الشهر", value: (r) => r.points },
    { key: "level", label: "المستوى", value: (r) => r.level },
  ];
  const asRecords = () =>
    list.map((r) => Object.fromEntries(cols.map((c) => [c.label, c.value(r)])));
  return (
    <>
      <Card className="qp-no-print mb-4 flex flex-wrap items-center gap-2.5 p-3">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="ابحث باسم العضو"
          className="min-w-[14rem] flex-1"
        />
        <Select
          label="الترتيب"
          value={sort}
          onChange={(v) => setSort(v as Sort)}
          className="w-48"
          options={[
            { value: "points", label: "الأعلى نقاطًا" },
            { value: "hours", label: "الأعلى ساعات" },
            { value: "completed", label: "الأكثر إنجازًا" },
            { value: "rate", label: "أعلى نسبة إنجاز" },
            { value: "overdue", label: "الأكثر تأخرًا" },
          ]}
        />
        {can("data.export") && <ExportButtons onExport={(f) => onExport(asRecords(), f)} />}
      </Card>
      {loading ? (
        <Skeleton className="h-96" />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="qp-scroll-x">
            <table className="w-full min-w-[56rem] text-[13px]">
              <caption className="sr-only">أداء الأعضاء</caption>
              <thead className="bg-white/45 text-xs text-muted-foreground">
                <tr>
                  {cols.map((c) => (
                    <th
                      key={c.key}
                      scope="col"
                      className="px-3 py-3 text-start font-medium whitespace-nowrap"
                    >
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map((r) => (
                  <tr key={r.memberId} className="border-t border-[var(--qp-line)]">
                    {cols.map((c) => (
                      <td
                        key={c.key}
                        className={`px-3 py-2.5 whitespace-nowrap ${typeof c.value(r) === "number" ? "tabular-nums" : ""}`}
                      >
                        {typeof c.value(r) === "number" ? fmt(c.value(r) as number) : c.value(r)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Pagination
        page={paged.page}
        pages={paged.pages}
        onChange={paged.setPage}
        total={list.length}
      />
    </>
  );
}
