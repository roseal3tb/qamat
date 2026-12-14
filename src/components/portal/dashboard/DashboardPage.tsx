/* الرئيسية — لوحة العضو الشخصية (كل الأرقام محسوبة من البيانات) */
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlarmClock,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Flag,
  Hand,
  Inbox,
  ListChecks,
  Megaphone,
  Pin,
  Plus,
  Sparkles,
  Target,
  Trophy,
  TrendingUp,
  UserPen,
} from "lucide-react";
import { useMemo, useState } from "react";
import { greeting, relativeTime, todayISO } from "@/lib/portal/dates";
import {
  useActivity,
  useAnnouncementsFeed,
  useDirectory,
  useMemberMonthly,
  useMemberStats,
  useTasks,
} from "@/lib/portal/queries";
import { levelProgress, effectiveStatus } from "@/lib/portal/rules";
import { usePerms } from "@/lib/portal/session";
import type { Announcement } from "@/lib/portal/types";
import { ChartFrame, MonthlyBars } from "../ui/charts";
import { PortalDialog } from "../ui/dialog";
import {
  Avatar,
  Chip,
  DemoBadge,
  EmptyState,
  ErrorState,
  LevelBadge,
  MembershipBadge,
  Meter,
  PButton,
  PageSkeleton,
  Panel,
  Rise,
  Segmented,
  StatCard,
  fmt,
} from "../ui/kit";
import { TaskRow } from "../tasks/shared";
import { TaskFormDialog } from "../tasks/TaskFormDialog";

export function DashboardPage({ announcementId }: { announcementId?: string | undefined }) {
  const { me, can } = usePerms();
  const navigate = useNavigate();
  const stats = useMemberStats(me.id);
  const monthly = useMemberMonthly(me.id, 6);
  const mine = useTasks({ scope: "mine" });
  const review = useTasks({ scope: "review" }, can("tasks.review"));
  const open = useTasks({ scope: "open" });
  const feed = useAnnouncementsFeed();
  const activity = useActivity(me.id);
  const { dir } = useDirectory();
  const [metric, setMetric] = useState<"points" | "hours">("points");
  const [createOpen, setCreateOpen] = useState(false);
  const today = todayISO();

  const upcoming = useMemo(
    () =>
      (mine.data ?? [])
        .filter(
          (t) => !t.archived && ["new", "in_progress", "changes_requested"].includes(t.status),
        )
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .slice(0, 5),
    [mine.data],
  );
  const opened = (feed.data ?? []).find((a) => a.id === announcementId) ?? null;

  if (stats.isError) return <ErrorState onRetry={() => void stats.refetch()} />;
  if (!stats.data || !dir) return <PageSkeleton />;
  const s = stats.data;
  const dept = dir.department(me.departmentId);
  const committee = dir.committee(me.committeeId);
  const first = me.fullName.split(" ")[0];
  const progress = levelProgress(s.points, [s.level, ...(s.nextLevel ? [s.nextLevel] : [])]);
  const changes = (mine.data ?? []).filter((t) => t.status === "changes_requested").length;

  return (
    <div className="flex flex-col gap-5">
      {/* الترحيب والهوية */}
      <Rise>
        <section className="qp-hero p-5 sm:p-7">
          <div className="qp-hero-grid" aria-hidden />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <Avatar
                name={me.fullName}
                src={me.avatar}
                size={76}
                ring="#c9ab7e"
                className="hidden sm:inline-grid"
              />
              <Avatar
                name={me.fullName}
                src={me.avatar}
                size={56}
                ring="#c9ab7e"
                className="sm:hidden"
              />
              <div className="min-w-0">
                <p className="text-[13px] text-[rgba(242,237,226,0.7)]">{greeting()}،</p>
                <h1 className="text-[clamp(1.5rem,3.4vw,2.1rem)] font-semibold leading-[1.3] text-[#f7f4ed]">
                  {first} 👋
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px] text-[rgba(242,237,226,0.78)]">
                  <span>{me.position}</span>
                  {(committee || dept) && <span aria-hidden>·</span>}
                  <span>{committee?.name ?? dept?.name}</span>
                </div>
              </div>
            </div>
            <div className="w-full rounded-2xl border border-white/12 bg-white/[0.06] p-4 backdrop-blur-sm lg:w-[22rem]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[rgba(242,237,226,0.7)]">مستواك الحالي</span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f4ed] px-2.5 py-0.5 text-xs font-semibold"
                  style={{ color: s.level.color }}
                >
                  {s.level.name}
                </span>
              </div>
              <Meter value={progress} className="mt-3 bg-white/15" label="التقدم للمستوى التالي" />
              <p className="mt-2 text-[11.5px] text-[rgba(242,237,226,0.72)]">
                {s.nextLevel
                  ? `${fmt(s.nextLevel.minPoints - s.points)} نقطة للوصول إلى «${s.nextLevel.name}»`
                  : "وصلت لأعلى مستوى — قامة 🌿"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-[#f2ede2]">
                  {s.monthRank
                    ? `المركز ${s.monthRank} من ${s.boardSize} هذا الشهر`
                    : s.boardSize
                      ? "لم تدخل ترتيب الشهر بعد"
                      : "قيادة المبادرة خارج المنافسة"}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-[#f2ede2]">
                  العضوية:{" "}
                  {me.status === "active"
                    ? "نشطة"
                    : me.status === "on_leave"
                      ? "في إجازة"
                      : "غير نشطة"}
                </span>
              </div>
            </div>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-2">
            <QuickAction to="/portal/tasks" icon={ListChecks} label="مهامي" />
            <QuickAction
              to="/portal/tasks"
              search={{ tab: "open" }}
              icon={Hand}
              label={`مهام متاحة${open.data?.length ? ` (${open.data.length})` : ""}`}
            />
            {can("tasks.review") && (
              <QuickAction
                to="/portal/tasks"
                search={{ tab: "review" }}
                icon={Inbox}
                label={`للمراجعة${review.data?.length ? ` (${review.data.length})` : ""}`}
              />
            )}
            {can("tasks.create") && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="qp-tap inline-flex h-9 items-center gap-1.5 rounded-full bg-[#c9ab7e] px-4 text-[13px] font-medium text-[#14202a] transition-all hover:brightness-105"
              >
                <Plus className="size-4" /> مهمة جديدة
              </button>
            )}
            <QuickAction to="/portal/profile" icon={UserPen} label="ملفي" />
          </div>
        </section>
      </Rise>

      {changes > 0 && (
        <Link
          to="/portal/tasks"
          className="qp-card flex items-center gap-3 border-[rgba(27,38,74,0.2)] p-4 transition-colors hover:bg-white/70"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-[rgba(27,38,74,0.08)] text-[var(--qp-navy)]">
            <Flag className="size-5" />
          </span>
          <span className="flex-1 text-sm">
            <b>
              {fmt(changes)} {changes === 1 ? "مهمة تحتاج" : "مهام تحتاج"} إلى تعديل
            </b>
            <span className="block text-xs text-muted-foreground">
              راجع ملاحظات المراجع وأعد التسليم
            </span>
          </span>
          <ArrowLeft className="size-4 text-muted-foreground" />
        </Link>
      )}

      {/* الإحصائيات */}
      <section aria-label="ملخص الأداء" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="المهام المسندة" value={s.assigned} icon={ListChecks} to="/portal/tasks" />
        <StatCard
          label="المكتملة"
          value={s.completed}
          icon={CheckCircle2}
          tone="teal"
          hint={`نسبة الإنجاز ${s.completionRate}%`}
        />
        <StatCard
          label="قيد العمل"
          value={s.pending + s.inReview}
          icon={Clock3}
          tone="navy"
          hint={`${fmt(s.inReview)} بانتظار المراجعة`}
        />
        <StatCard
          label="المتأخرة"
          value={s.overdue}
          icon={AlarmClock}
          tone="danger"
          hint={s.overdue ? "تحتاج انتباهك" : "لا شيء متأخر 👏"}
        />
        <StatCard
          label="نسبة الإنجاز"
          value={s.completionRate}
          suffix="%"
          icon={Target}
          tone="teal"
        />
        <StatCard
          label="الساعات المعتمدة"
          value={s.hours}
          icon={Clock3}
          tone="gold"
          hint={`${fmt(s.monthHours)} هذا الشهر`}
          decimals={s.hours % 1 ? 1 : 0}
        />
        <StatCard
          label="النقاط"
          value={s.points}
          icon={Sparkles}
          tone="gold"
          hint={`+${fmt(s.monthPoints)} هذا الشهر`}
        />
        <StatCard
          label="ترتيب الشهر"
          value={s.monthRank ?? 0}
          icon={Trophy}
          tone="navy"
          hint={s.monthRank ? `من ${fmt(s.boardSize)} في لوحتك` : "أول نقطة معتمدة تُدخلك الترتيب"}
          to="/portal/leaderboard"
        />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <ChartFrame
            title="تقدمك الشهري"
            description={
              metric === "points"
                ? "النقاط المعتمدة في آخر ستة أشهر"
                : "الساعات المعتمدة في آخر ستة أشهر"
            }
            columns={["الشهر", "النقاط", "الساعات", "المهام المعتمدة"]}
            rows={(monthly.data ?? []).map((m) => [m.label, m.points, m.hours, m.completed])}
            action={
              <Segmented
                id="dash-metric"
                label="المقياس"
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "points", label: "النقاط" },
                  { value: "hours", label: "الساعات" },
                ]}
              />
            }
          >
            {monthly.data ? (
              <MonthlyBars
                data={monthly.data}
                dataKey={metric}
                unit={metric === "points" ? "نقطة" : "ساعة"}
                color={metric === "points" ? "#19474c" : "#8a7150"}
              />
            ) : (
              <div className="qp-skeleton h-[220px]" />
            )}
          </ChartFrame>

          <Panel
            title="المواعيد القادمة"
            icon={AlarmClock}
            action={
              <Link to="/portal/tasks" className="text-xs text-accent-strong hover:underline">
                كل المهام
              </Link>
            }
            bodyClassName="-mx-3"
          >
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="لا مهام مفتوحة"
                description="ألقِ نظرة على المهام المتاحة للاستلام في إدارتك."
              />
            ) : (
              upcoming.map((t) => <TaskRow key={t.id} task={t} dir={dir} />)
            )}
          </Panel>

          {can("tasks.review") && (
            <Panel
              title="بانتظار مراجعتك"
              icon={ClipboardCheck}
              action={
                <Link
                  to="/portal/tasks"
                  search={{ tab: "review" }}
                  className="text-xs text-accent-strong hover:underline"
                >
                  فتح الكل
                </Link>
              }
              bodyClassName="-mx-3"
            >
              {(review.data ?? []).length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="لا تسليمات معلّقة"
                  description="كل التسليمات في نطاقك تمت مراجعتها."
                />
              ) : (
                (review.data ?? [])
                  .slice(0, 5)
                  .map((t) => <TaskRow key={t.id} task={t} dir={dir} showAssignee />)
              )}
            </Panel>
          )}
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <Panel title="آخر الإعلانات" icon={Megaphone}>
            {!feed.data ? (
              <div className="flex flex-col gap-3">
                <div className="qp-skeleton h-16" />
                <div className="qp-skeleton h-16" />
              </div>
            ) : feed.data.length === 0 ? (
              <EmptyState icon={Megaphone} title="لا إعلانات حاليًا" />
            ) : (
              <ul className="flex flex-col gap-2.5">
                {feed.data.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() =>
                        void navigate({ to: "/portal", search: { announcement: a.id } })
                      }
                      className="qp-well block w-full p-3.5 text-start transition-colors hover:bg-white/80"
                    >
                      <span className="flex items-center gap-2">
                        {a.pinned && (
                          <Pin
                            className="size-3.5 shrink-0 text-accent-strong"
                            aria-label="مثبّت"
                          />
                        )}
                        <b className="line-clamp-1 text-[13.5px]">{a.title}</b>
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs leading-6 text-muted-foreground">
                        {a.body}
                      </span>
                      <span className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        {dir.member(a.authorId)?.fullName} ·{" "}
                        {a.publishedAt ? relativeTime(a.publishedAt) : ""}
                        {a.source === "demo" && <DemoBadge className="scale-90" />}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="نشاطك الأخير" icon={TrendingUp}>
            {!activity.data ? (
              <div className="qp-skeleton h-40" />
            ) : activity.data.length === 0 ? (
              <EmptyState icon={TrendingUp} title="لا نشاط بعد" />
            ) : (
              <ol className="relative flex flex-col gap-4 ps-5 before:absolute before:inset-y-1 before:start-[5px] before:w-px before:bg-[var(--qp-line-strong)]">
                {activity.data.slice(0, 6).map((a) => (
                  <li key={a.id} className="relative">
                    <span
                      className="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-[#eef3f1] bg-accent"
                      aria-hidden
                    />
                    {a.link ? (
                      <Link to={a.link} className="block text-[13px] leading-6 hover:text-primary">
                        {a.text}
                      </Link>
                    ) : (
                      <p className="text-[13px] leading-6">{a.text}</p>
                    )}
                    <span className="text-[11px] text-muted-foreground">{relativeTime(a.at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel title="عضويتك" icon={UserPen}>
            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              <div>
                <dt className="text-xs text-muted-foreground">الإدارة</dt>
                <dd className="mt-0.5 font-medium">{dept?.name ?? "قيادة المبادرة"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">اللجنة</dt>
                <dd className="mt-0.5 font-medium">{committee?.name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">الحالة</dt>
                <dd className="mt-1">
                  <MembershipBadge status={me.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">المستوى</dt>
                <dd className="mt-1">
                  <LevelBadge level={s.level} size="sm" />
                </dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(mine.data ?? []).filter((t) => effectiveStatus(t, today) === "in_review").length >
                0 && (
                <Chip tone="gold">{`${fmt((mine.data ?? []).filter((t) => t.status === "in_review").length)} تسليم بانتظار المراجعة`}</Chip>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <AnnouncementDialog
        announcement={opened}
        onClose={() => void navigate({ to: "/portal", search: {}, replace: true })}
        authorName={dir.member(opened?.authorId)?.fullName}
      />
      {can("tasks.create") && <TaskFormDialog open={createOpen} onOpenChange={setCreateOpen} />}
      {/* زر بحجم إصبع للجوال */}
      <div className="h-2 lg:hidden" />
      {!can("tasks.create") && open.data && open.data.length > 0 && (
        <Link
          to="/portal/tasks"
          search={{ tab: "open" }}
          className="qp-card flex items-center justify-between gap-3 p-4 text-sm hover:bg-white/70"
        >
          <span className="flex items-center gap-3">
            <Hand className="size-5 text-accent-strong" />
            {fmt(open.data.length)} مهام مفتوحة للاستلام في إدارتك
          </span>
          <PButton size="sm" variant="secondary">
            استعراض
          </PButton>
        </Link>
      )}
    </div>
  );
}

function QuickAction({
  to,
  search,
  icon: Icon,
  label,
}: {
  to: string;
  search?: Record<string, string> | undefined;
  icon: typeof ListChecks;
  label: string;
}) {
  return (
    <Link
      to={to}
      search={search ?? {}}
      className="qp-tap inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-4 text-[13px] text-[#f2ede2] transition-colors hover:bg-white/15"
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </Link>
  );
}

function AnnouncementDialog({
  announcement: a,
  onClose,
  authorName,
}: {
  announcement: Announcement | null;
  onClose: () => void;
  authorName?: string | undefined;
}) {
  return (
    <PortalDialog
      open={!!a}
      onOpenChange={(o) => !o && onClose()}
      title={a?.title ?? ""}
      description={
        a
          ? `${authorName ?? ""}${a.publishedAt ? ` · ${relativeTime(a.publishedAt)}` : ""}`
          : undefined
      }
      footer={
        <PButton variant="secondary" onClick={onClose}>
          إغلاق
        </PButton>
      }
    >
      {a?.source === "demo" && <DemoBadge className="mb-3" label="إعلان تجريبي" />}
      <p className="whitespace-pre-line text-sm leading-8">{a?.body}</p>
    </PortalDialog>
  );
}
