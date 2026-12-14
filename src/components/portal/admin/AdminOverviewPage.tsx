/* نظرة عامة — مؤشرات المبادرة (أو الإدارة حسب النطاق) */
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlarmClock,
  Building2,
  CheckCircle2,
  ClipboardList,
  Gauge,
  Hourglass,
  Inbox,
  Users,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { CHART_COLORS, STATUS_LABEL } from "@/lib/portal/constants";
import { currentMonth, monthLabel, relativeTime } from "@/lib/portal/dates";
import {
  useAudit,
  useBoardMonths,
  useDirectory,
  useOverview,
  useTasks,
} from "@/lib/portal/queries";
import { usePerms } from "@/lib/portal/session";
import type { EffectiveStatus } from "@/lib/portal/types";
import { ChartFrame, HBarList, MonthlyBars } from "../ui/charts";
import { ErrorState, PageSkeleton, Panel, Segmented, Select, StatCard, fmt } from "../ui/kit";
import { TaskRow } from "../tasks/shared";
import { AdminHeader } from "./shared";

export function AdminOverviewPage() {
  const { can } = usePerms();
  const [month, setMonth] = useState(currentMonth());
  const [deptMetric, setDeptMetric] = useState<"points" | "completionRate">("points");
  const months = useBoardMonths();
  const q = useOverview(month);
  const audit = useAudit(can("audit.view"));
  const review = useTasks({ scope: "review" }, can("tasks.review"));
  const { dir } = useDirectory();

  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (!q.data || !dir) return <PageSkeleton />;
  const o = q.data;
  const colorOf = (id: string) =>
    CHART_COLORS[
      Math.max(
        0,
        dir.departments.findIndex((d) => d.id === id),
      ) % CHART_COLORS.length
    ]!;
  const order: EffectiveStatus[] = [
    "new",
    "in_progress",
    "changes_requested",
    "overdue",
    "in_review",
    "completed",
  ];
  const statusColor: Record<string, string> = {
    new: "#3f6a8a",
    in_progress: "#19474c",
    changes_requested: "#1b264a",
    overdue: "#b94a48",
    in_review: "#a88d68",
    completed: "#2f7a5f",
  };

  return (
    <div>
      <AdminHeader
        title="نظرة عامة"
        subtitle={`مؤشرات ${monthLabel(month)}`}
        actions={
          <Select
            label="الشهر"
            value={month}
            onChange={setMonth}
            className="w-44"
            options={(months.data ?? [month]).map((k) => ({ value: k, label: monthLabel(k) }))}
          />
        }
      />

      <section
        className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        aria-label="المؤشرات الرئيسية"
      >
        <StatCard
          label="إجمالي الأعضاء"
          value={o.members}
          icon={Users}
          hint={`${fmt(o.activeMembers)} نشط`}
          to="/portal/admin/members"
        />
        <StatCard
          label="الأعضاء النشطون"
          value={o.activeMembers}
          icon={UserCheck}
          tone="teal"
          hint={`${o.members ? Math.round((o.activeMembers / o.members) * 100) : 0}% من الأعضاء`}
        />
        <StatCard
          label="الإدارات"
          value={o.departments}
          icon={Building2}
          tone="navy"
          to="/portal/admin/departments"
        />
        <StatCard
          label="المشاركة"
          value={o.engagement}
          suffix="%"
          icon={Gauge}
          tone="gold"
          hint="أعضاء نشطون اعتُمدت لهم ساعات هذا الشهر"
        />
        <StatCard
          label="مهام قيد العمل"
          value={o.pendingTasks}
          icon={ClipboardList}
          tone="navy"
          hint={`${fmt(o.inReview)} بانتظار المراجعة`}
          to="/portal/admin/tasks"
        />
        <StatCard
          label="المهام المكتملة"
          value={o.completedTasks}
          icon={CheckCircle2}
          tone="teal"
        />
        <StatCard label="المهام المتأخرة" value={o.overdueTasks} icon={AlarmClock} tone="danger" />
        <StatCard
          label="ساعات الشهر المعتمدة"
          value={o.hours}
          icon={Hourglass}
          tone="gold"
          hint={`${fmt(o.points)} نقطة`}
          decimals={o.hours % 1 ? 1 : 0}
        />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <ChartFrame
            title="الساعات المعتمدة شهريًا"
            description="آخر ستة أشهر ضمن نطاقك"
            columns={["الشهر", "الساعات", "النقاط", "المهام المعتمدة"]}
            rows={o.monthly.map((m) => [m.label, m.hours, m.points, m.completed])}
          >
            <MonthlyBars data={o.monthly} dataKey="hours" unit="ساعة" />
          </ChartFrame>
          <ChartFrame
            title="أداء الإدارات"
            description={
              deptMetric === "points"
                ? `النقاط المعتمدة في ${monthLabel(month)}`
                : "نسبة إنجاز المهام المسندة"
            }
            columns={["الإدارة", "الأعضاء", "النقاط", "الساعات", "نسبة الإنجاز", "المتأخرة"]}
            rows={o.byDepartment.map((d) => [
              d.name,
              d.members,
              d.points,
              d.hours,
              `${d.completionRate}%`,
              d.overdueTasks,
            ])}
            action={
              <Segmented
                id="ov-dept"
                label="المقياس"
                value={deptMetric}
                onChange={setDeptMetric}
                options={[
                  { value: "points", label: "النقاط" },
                  { value: "completionRate", label: "الإنجاز" },
                ]}
              />
            }
          >
            <HBarList
              unit={deptMetric === "points" ? "نقطة" : "%"}
              max={deptMetric === "completionRate" ? 100 : undefined}
              items={o.byDepartment.map((d) => ({
                key: d.departmentId,
                label: d.name,
                value: d[deptMetric],
                color: colorOf(d.departmentId),
              }))}
            />
          </ChartFrame>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5">
          <ChartFrame
            title="حالات المهام"
            description="كل المهام المسندة ضمن نطاقك"
            columns={["الحالة", "العدد"]}
            rows={order.map((s) => [
              STATUS_LABEL[s],
              o.statusBreakdown.find((x) => x.status === s)?.count ?? 0,
            ])}
          >
            <HBarList
              unit="مهمة"
              items={order.map((s) => ({
                key: s,
                label: STATUS_LABEL[s],
                value: o.statusBreakdown.find((x) => x.status === s)?.count ?? 0,
                color: statusColor[s]!,
              }))}
            />
          </ChartFrame>
          {can("tasks.review") && (
            <Panel
              title="بانتظار المراجعة"
              icon={Inbox}
              action={
                <Link
                  to="/portal/admin/tasks"
                  className="text-xs text-accent-strong hover:underline"
                >
                  إدارة المهام
                </Link>
              }
              bodyClassName="-mx-3"
            >
              {(review.data ?? []).length === 0 ? (
                <p className="px-3 text-[13px] text-muted-foreground">
                  لا تسليمات معلّقة في نطاقك.
                </p>
              ) : (
                (review.data ?? [])
                  .slice(0, 5)
                  .map((t) => <TaskRow key={t.id} task={t} dir={dir} showAssignee />)
              )}
            </Panel>
          )}
          {can("audit.view") && (
            <Panel
              title="آخر النشاط الإداري"
              icon={Activity}
              action={
                <Link
                  to="/portal/admin/settings"
                  search={{ tab: "audit" }}
                  className="text-xs text-accent-strong hover:underline"
                >
                  سجل التدقيق
                </Link>
              }
            >
              <ul className="flex flex-col gap-3">
                {(audit.data ?? [])
                  .filter((a) => a.action !== "login" && a.action !== "logout")
                  .slice(0, 7)
                  .map((a) => (
                    <li key={a.id} className="flex items-start gap-3 text-[13px]">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block leading-6">
                          <b className="font-medium">
                            {dir.member(a.actorId)?.fullName ?? "النظام"}
                          </b>{" "}
                          · {a.summary}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {relativeTime(a.at)}
                        </span>
                      </span>
                    </li>
                  ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
