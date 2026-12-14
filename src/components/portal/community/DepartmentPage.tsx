/* صفحة الإدارة — القيادة، اللجان، الأعضاء، المهام النشطة، الإنجازات، والإحصائيات */
import { Link } from "@tanstack/react-router";
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Hourglass,
  ListTodo,
  Sparkles,
  Users,
} from "lucide-react";
import { useMemo } from "react";
import { currentMonth, monthLabel } from "@/lib/portal/dates";
import { inScope, hasPermission } from "@/lib/portal/permissions";
import {
  useDepartmentMonthly,
  useDepartmentStats,
  useDirectory,
  useLeaderboard,
  useRecognitionEntries,
  useRecognitionPeriods,
  useTasks,
} from "@/lib/portal/queries";
import { usePerms } from "@/lib/portal/session";
import type { Member } from "@/lib/portal/types";
import { PortalNotFound } from "../guards";
import { TaskRow } from "../tasks/shared";
import { ChartFrame, MonthlyBars } from "../ui/charts";
import {
  Avatar,
  Chip,
  EmptyState,
  ErrorState,
  PageHeader,
  PageSkeleton,
  Panel,
  StatCard,
  fmt,
} from "../ui/kit";
import { DEPT_ICON } from "../ui/icons";

export function DepartmentPage({ id }: { id: string }) {
  const { me, rp } = usePerms();
  const { dir, isError, refetch } = useDirectory();
  const stats = useDepartmentStats(id);
  const monthly = useDepartmentMonthly(id, 6);
  const month = currentMonth();
  const board = useLeaderboard(month, "members");
  const periods = useRecognitionPeriods();
  const entries = useRecognitionEntries();
  const seesTasks =
    (hasPermission(me, "tasks.review", rp) || hasPermission(me, "tasks.manage", rp)) &&
    inScope(me, { departmentId: id, committeeId: null });
  const tasks = useTasks({ scope: "managed", departmentId: id }, seesTasks);
  const openTasks = useTasks({ scope: "open", departmentId: id });

  const recognitions = useMemo(
    () =>
      (entries.data ?? [])
        .filter((e) => e.departmentId === id)
        .map((e) => ({ e, p: periods.data?.find((p) => p.id === e.periodId) })),
    [entries.data, periods.data, id],
  );

  if (isError) return <ErrorState onRetry={refetch} />;
  if (!dir) return <PageSkeleton />;
  const d = dir.department(id);
  if (!d) return <PortalNotFound title="الإدارة غير موجودة" />;
  const Icon = DEPT_ICON[d.icon];
  const members = dir.members.filter((m) => m.departmentId === d.id);
  const committees = dir.committees.filter((c) => c.departmentId === d.id);
  const leader = dir.member(d.leaderId);
  const deputy = dir.member(d.deputyId);
  const top = (board.data ?? [])
    .filter((r) => r.departmentId === d.id && r.rank !== null)
    .slice(0, 3);
  const unassigned = members.filter(
    (m) => !m.committeeId && m.role !== "dept_leader" && m.role !== "dept_deputy",
  );

  return (
    <div>
      <PageHeader
        back={{ to: "/portal/community", label: "المجتمع" }}
        title={
          <span className="flex items-center gap-3">
            <span
              className="grid size-11 shrink-0 place-items-center rounded-2xl"
              style={{ color: d.tint, background: `color-mix(in srgb, ${d.tint} 10%, white)` }}
            >
              <Icon className="size-6" />
            </span>
            {d.name}
          </span>
        }
        subtitle={d.description}
      />

      <section
        className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        aria-label="إحصائيات الإدارة"
      >
        <StatCard
          label="الأعضاء"
          value={stats.data?.members ?? members.length}
          icon={Users}
          hint={stats.data ? `${fmt(stats.data.activeMembers)} نشط` : undefined}
        />
        <StatCard
          label="المهام النشطة"
          value={stats.data?.activeTasks ?? 0}
          icon={ListTodo}
          tone="navy"
          hint={
            stats.data
              ? `${fmt(stats.data.overdueTasks)} متأخرة · ${fmt(stats.data.inReview)} للمراجعة`
              : undefined
          }
        />
        <StatCard
          label="المهام المكتملة"
          value={stats.data?.completedTasks ?? 0}
          icon={CheckCircle2}
          hint={stats.data ? `نسبة الإنجاز ${stats.data.completionRate}%` : undefined}
        />
        <StatCard
          label="الساعات المعتمدة"
          value={stats.data?.hours ?? 0}
          icon={Hourglass}
          tone="gold"
          hint={stats.data ? `${fmt(stats.data.points)} نقطة` : undefined}
        />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          <Panel title="القيادة">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ["قائد الإدارة", leader],
                ["نائب الإدارة", deputy],
              ].map(([label, m]) => (
                <PersonTile
                  key={label as string}
                  label={label as string}
                  m={m as Member | undefined}
                />
              ))}
            </div>
          </Panel>

          {committees.map((c) => {
            const cm = members.filter((m) => m.committeeId === c.id);
            const lead = dir.member(c.leaderId);
            const dep = dir.member(c.deputyId);
            return (
              <Panel key={c.id} title={c.name} description={`${fmt(cm.length)} عضو`}>
                {c.description && (
                  <p className="mb-4 whitespace-pre-line text-[13px] leading-7 text-muted-foreground">
                    {c.description}
                  </p>
                )}
                {(lead || dep) && (
                  <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {lead && <PersonTile label="قائد اللجنة" m={lead} />}
                    {dep && <PersonTile label="نائب قائد اللجنة" m={dep} />}
                  </div>
                )}
                <ul className="flex flex-wrap gap-2">
                  {cm
                    .filter((m) => m.id !== c.leaderId && m.id !== c.deputyId)
                    .map((m) => (
                      <li key={m.id}>
                        <Link
                          to="/portal/community/$id"
                          params={{ id: m.id }}
                          className="inline-flex items-center gap-2 rounded-full border border-[var(--qp-line)] bg-white/60 py-1 pe-3 ps-1 text-xs transition-colors hover:border-accent hover:bg-white"
                        >
                          <Avatar name={m.fullName} src={m.avatar} size={24} />
                          {m.fullName}
                        </Link>
                      </li>
                    ))}
                </ul>
              </Panel>
            );
          })}
          {unassigned.length > 0 && (
            <Panel title="أعضاء دون لجنة محددة">
              <ul className="flex flex-wrap gap-2">
                {unassigned.map((m) => (
                  <li key={m.id}>
                    <Link
                      to="/portal/community/$id"
                      params={{ id: m.id }}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--qp-line)] bg-white/60 py-1 pe-3 ps-1 text-xs hover:bg-white"
                    >
                      <Avatar name={m.fullName} src={m.avatar} size={24} />
                      {m.fullName}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <ChartFrame
            title="النقاط المعتمدة للإدارة"
            description="آخر ستة أشهر"
            columns={["الشهر", "النقاط", "الساعات", "المهام المعتمدة"]}
            rows={(monthly.data ?? []).map((m) => [m.label, m.points, m.hours, m.completed])}
          >
            {monthly.data ? (
              <MonthlyBars data={monthly.data} dataKey="points" unit="نقطة" color={d.tint} />
            ) : (
              <div className="qp-skeleton h-[220px]" />
            )}
          </ChartFrame>
        </div>

        <aside className="flex flex-col gap-5 lg:col-span-4">
          <Panel
            title={seesTasks ? "المهام النشطة" : "مهام مفتوحة للاستلام"}
            icon={ClipboardList}
            bodyClassName="-mx-3"
          >
            {(() => {
              const list = (
                seesTasks
                  ? (tasks.data ?? []).filter(
                      (t) =>
                        ["new", "in_progress", "changes_requested", "in_review"].includes(
                          t.status,
                        ) && t.assigneeId,
                    )
                  : (openTasks.data ?? [])
              ).slice(0, 6);
              return list.length ? (
                list.map((t) => <TaskRow key={t.id} task={t} dir={dir} showAssignee={seesTasks} />)
              ) : (
                <EmptyState icon={ClipboardList} title="لا مهام هنا الآن" />
              );
            })()}
          </Panel>

          <Panel title={`الأعلى نقاطًا · ${monthLabel(month)}`} icon={Sparkles}>
            {top.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">لا نقاط معتمدة هذا الشهر بعد.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {top.map((r, i) => (
                  <li key={r.memberId} className="flex items-center gap-3">
                    <b className="w-5 text-center text-accent-strong">{i + 1}</b>
                    <Avatar name={r.fullName} src={r.avatar} size={32} />
                    <Link
                      to="/portal/community/$id"
                      params={{ id: r.memberId }}
                      className="min-w-0 flex-1 truncate text-[13px] hover:text-primary"
                    >
                      {r.fullName}
                    </Link>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {r.points !== null ? `${fmt(r.points)} نقطة` : "—"}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel title="إنجازات الإدارة" icon={Award}>
            {recognitions.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">
                لا تكريمات مسجلة لهذه الإدارة بعد.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {recognitions.slice(0, 8).map(({ e, p }) => (
                  <li key={e.id}>
                    <Link
                      to="/portal/recognition/$id"
                      params={{ id: e.id }}
                      className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-[13px] hover:bg-white/60"
                    >
                      <span className="min-w-0 truncate">{e.name}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground">{p?.label}</span>
                        {p?.origin === "demo" && (
                          <Chip tone="gold" className="scale-90">
                            تجريبي
                          </Chip>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function PersonTile({ label, m }: { label: string; m: Member | undefined }) {
  const inner = (
    <>
      <Avatar
        name={m?.fullName ?? "—"}
        src={m?.avatar}
        size={44}
        ring={m ? "#a88d68" : undefined}
      />
      <span className="min-w-0">
        <span className="block text-[11px] text-muted-foreground">{label}</span>
        <b className="block truncate text-[14px]">{m?.fullName ?? "غير محدد"}</b>
        {m && (
          <span className="block truncate text-[11.5px] text-muted-foreground">{m.position}</span>
        )}
      </span>
    </>
  );
  return m ? (
    <Link
      to="/portal/community/$id"
      params={{ id: m.id }}
      className="qp-well flex items-center gap-3 p-3 transition-colors hover:bg-white/80"
    >
      {inner}
    </Link>
  ) : (
    <div className="qp-well flex items-center gap-3 p-3 opacity-70">{inner}</div>
  );
}
