/* عرض الملف الشخصي — مشترك بين «حسابي» وملفات الأعضاء في المجتمع */
import { Link } from "@tanstack/react-router";
import {
  Award,
  CalendarDays,
  Clock,
  Crown,
  Flag,
  Github,
  Globe,
  Hourglass,
  Linkedin,
  Lock,
  Mail,
  Mountain,
  PencilLine,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { useState } from "react";
import { ROLE_LABEL } from "@/lib/portal/constants";
import { fullDate, relativeTime, shortDate } from "@/lib/portal/dates";
import { canViewMemberPrivate, canViewProfile } from "@/lib/portal/permissions";
import {
  useAchievements,
  useActivity,
  useContributions,
  useDirectory,
  useMemberMonthly,
  useMemberStats,
} from "@/lib/portal/queries";
import { levelProgress } from "@/lib/portal/rules";
import { usePerms } from "@/lib/portal/session";
import type { Achievement, Member } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { ChartFrame, MonthlyBars } from "../ui/charts";
import {
  Avatar,
  Chip,
  EmptyState,
  LevelBadge,
  MembershipBadge,
  Meter,
  PButton,
  Panel,
  Segmented,
  Skeleton,
  StatCard,
  fmt,
} from "../ui/kit";

type Tab = "overview" | "achievements" | "contributions" | "activity";

export function ProfileView({
  member,
  onEdit,
}: {
  member: Member;
  onEdit?: (() => void) | undefined;
}) {
  const { me, rp } = usePerms();
  const { dir } = useDirectory();
  const self = me.id === member.id;
  const statsVisible = self || member.privacy.showStats || canViewMemberPrivate(me, rp, member);
  const profileVisible = canViewProfile(me, member);
  const stats = useMemberStats(member.id, statsVisible);
  const [tab, setTab] = useState<Tab>("overview");
  const dept = dir?.department(member.departmentId);
  const committee = dir?.committee(member.committeeId);
  const links = Object.entries(member.links).filter(([, v]) => !!v) as [
    keyof Member["links"],
    string,
  ][];

  return (
    <div className="flex flex-col gap-5">
      <section className="qp-card relative overflow-hidden p-5 sm:p-7">
        <div
          className="absolute inset-x-0 top-0 h-28 bg-[linear-gradient(140deg,#1b264a_0%,#19474c_60%,#123b40_100%)]"
          aria-hidden
        >
          <div className="qp-hero-grid opacity-80" />
        </div>
        <div className="relative flex flex-col gap-5 pt-10 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <Avatar name={member.fullName} src={member.avatar} size={104} ring="#a88d68" />
            <div className="min-w-0 sm:pb-1">
              <h1 className="text-[1.6rem] font-semibold leading-9">{member.fullName}</h1>
              <p className="text-sm text-muted-foreground">{member.position}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {dept && (
                  <Link to="/portal/community/departments/$id" params={{ id: dept.id }}>
                    <Chip tone="teal">{dept.name}</Chip>
                  </Link>
                )}
                {committee && <Chip tone="muted">{committee.name}</Chip>}
                {!dept && <Chip tone="navy">قيادة المبادرة</Chip>}
                <MembershipBadge status={member.status} />
                {stats.data && <LevelBadge level={stats.data.level} size="sm" />}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {onEdit && (
              <PButton icon={PencilLine} onClick={onEdit}>
                تعديل الملف
              </PButton>
            )}
          </div>
        </div>
        <dl className="relative mt-6 grid grid-cols-2 gap-4 border-t border-[var(--qp-line)] pt-5 text-[13px] sm:grid-cols-4">
          <Info icon={CalendarDays} label="عضو منذ" value={fullDate(member.joinedAt)} />
          <Info icon={Users} label="الدور في البوابة" value={ROLE_LABEL[member.role]} />
          <Info
            icon={Mail}
            label="البريد"
            value={
              member.email ? (
                <span dir="ltr">{member.email}</span>
              ) : (
                <span className="text-muted-foreground">مخفي</span>
              )
            }
          />
          <Info icon={Clock} label="آخر تحديث للملف" value={relativeTime(member.updatedAt)} />
        </dl>
      </section>

      {statsVisible && stats.data ? (
        <section
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
          aria-label="ملخص المساهمة"
        >
          <StatCard
            label="المهام المكتملة"
            value={stats.data.completed}
            icon={Flag}
            hint={`من ${fmt(stats.data.assigned)} مسندة`}
          />
          <StatCard
            label="الساعات المعتمدة"
            value={stats.data.hours}
            icon={Hourglass}
            tone="gold"
            decimals={stats.data.hours % 1 ? 1 : 0}
          />
          <StatCard label="النقاط" value={stats.data.points} icon={Sparkles} tone="gold" />
          <StatCard
            label="ترتيب الشهر"
            value={stats.data.monthRank ?? 0}
            icon={TrendingUp}
            tone="navy"
            hint={
              stats.data.monthRank
                ? `من ${fmt(stats.data.boardSize)}`
                : stats.data.boardSize
                  ? "لم يدخل الترتيب بعد"
                  : "خارج المنافسة"
            }
          />
        </section>
      ) : statsVisible ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : (
        <div className="qp-well flex items-center gap-2.5 p-4 text-[13px] text-muted-foreground">
          <Lock className="size-4" /> اختار {member.fullName.split(" ")[0]} إخفاء إحصائياته عن
          الأعضاء.
        </div>
      )}

      <Segmented
        id={`profile-${member.id}`}
        label="أقسام الملف"
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "نظرة عامة" },
          { value: "achievements", label: "الإنجازات" },
          ...(statsVisible ? [{ value: "contributions" as const, label: "سجل المساهمات" }] : []),
          { value: "activity", label: "النشاط" },
        ]}
      />

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <Panel title="نبذة">
              {!profileVisible ? (
                <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
                  <Lock className="size-4" /> الملف الكامل متاح لنطاق محدد حسب إعدادات خصوصية العضو.
                </p>
              ) : member.bio ? (
                <p className="text-[14px] leading-8">{member.bio}</p>
              ) : (
                <p className="text-[13px] text-muted-foreground">
                  {self ? "أضف نبذة قصيرة تعرّف بك." : "لم تُضف نبذة بعد."}
                </p>
              )}
              {profileVisible && (member.skills.length > 0 || member.interests.length > 0) && (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TagGroup title="المهارات" items={member.skills} tone="teal" />
                  <TagGroup title="الاهتمامات" items={member.interests} tone="gold" />
                </div>
              )}
              {profileVisible && links.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {links.map(([k, v]) => (
                    <a
                      key={k}
                      href={v}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--qp-line)] bg-white/60 px-3.5 text-xs transition-colors hover:border-accent hover:bg-white"
                    >
                      <LinkIcon k={k} />
                      {k === "website"
                        ? "الموقع"
                        : k === "x"
                          ? "X"
                          : k[0]!.toUpperCase() + k.slice(1)}
                    </a>
                  ))}
                </div>
              )}
            </Panel>
            {statsVisible && <MonthlyPanel memberId={member.id} />}
          </div>
          <div className="lg:col-span-5">
            {stats.data && statsVisible && <LevelPanel points={stats.data.points} />}
          </div>
        </div>
      )}
      {tab === "achievements" && <AchievementsGrid memberId={member.id} />}
      {tab === "contributions" && statsVisible && <ContributionsTable memberId={member.id} />}
      {tab === "activity" && <ActivityList memberId={member.id} />}
    </div>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-accent-strong" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 truncate font-medium">{value}</dd>
      </div>
    </div>
  );
}

function TagGroup({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "teal" | "gold";
}) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-medium text-muted-foreground">{title}</h3>
      {items.length ? (
        <div className="flex flex-wrap gap-1.5">
          {items.map((s) => (
            <Chip key={s} tone={tone}>
              {s}
            </Chip>
          ))}
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      )}
    </div>
  );
}

function LinkIcon({ k }: { k: string }) {
  if (k === "linkedin") return <Linkedin className="size-3.5" />;
  if (k === "github") return <Github className="size-3.5" />;
  if (k === "x") return <span className="text-[11px] font-bold">X</span>;
  return <Globe className="size-3.5" />;
}

function MonthlyPanel({ memberId }: { memberId: string }) {
  const q = useMemberMonthly(memberId, 6);
  return (
    <ChartFrame
      title="النقاط في آخر ستة أشهر"
      columns={["الشهر", "النقاط", "الساعات", "المهام المعتمدة"]}
      rows={(q.data ?? []).map((m) => [m.label, m.points, m.hours, m.completed])}
    >
      {q.data ? (
        <MonthlyBars data={q.data} dataKey="points" unit="نقطة" height={200} />
      ) : (
        <div className="qp-skeleton h-[200px]" />
      )}
    </ChartFrame>
  );
}

function LevelPanel({ points }: { points: number }) {
  const { settings } = usePerms();
  const levels = [...settings.rankLevels].sort((a, b) => a.minPoints - b.minPoints);
  const pct = levelProgress(points, levels);
  return (
    <Panel title="مسار المستويات" description="نظام مستويات تجريبي قابل للتعديل من إعدادات النظام">
      <ol className="flex flex-col gap-2.5">
        {levels.map((l, i) => {
          const reached = points >= l.minPoints;
          const current = reached && (levels[i + 1] ? points < levels[i + 1]!.minPoints : true);
          return (
            <li
              key={l.id}
              className={cn(
                "flex items-center gap-3 rounded-2xl border px-3 py-2.5",
                current ? "border-[rgba(168,141,104,0.45)] bg-white" : "border-transparent",
              )}
            >
              <span
                className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold"
                style={{
                  color: reached ? "#fff" : l.color,
                  background: reached ? l.color : `color-mix(in srgb, ${l.color} 10%, transparent)`,
                }}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-[13.5px]" style={{ color: reached ? l.color : undefined }}>
                  {l.name}
                </b>
                <span className="block truncate text-[11.5px] text-muted-foreground">
                  {l.description}
                </span>
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {fmt(l.minPoints)}+
              </span>
            </li>
          );
        })}
      </ol>
      <Meter value={pct} className="mt-4" label="التقدم داخل المستوى الحالي" />
      <p className="mt-2 text-xs text-muted-foreground">{fmt(points)} نقطة إجمالًا</p>
    </Panel>
  );
}

const ACH_ICON: Record<Achievement["icon"], typeof Flag> = {
  flag: Flag,
  clock: Clock,
  hourglass: Hourglass,
  mountain: Mountain,
  award: Award,
  users: Users,
  star: Star,
  crown: Crown,
};

function AchievementsGrid({ memberId }: { memberId: string }) {
  const q = useAchievements(memberId);
  if (!q.data) return <Skeleton className="h-56" />;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {q.data.map((a) => {
        const Icon = ACH_ICON[a.icon];
        return (
          <li
            key={a.id}
            className={cn(
              "qp-card flex flex-col items-center gap-2 p-5 text-center",
              !a.unlocked && "opacity-70",
            )}
          >
            <span
              className={cn(
                "grid size-14 place-items-center rounded-full",
                a.unlocked ? "text-[#14202a]" : "text-muted-foreground",
              )}
              style={{
                background: a.unlocked
                  ? "linear-gradient(150deg,#e3cba5,#a88d68)"
                  : "rgba(20,48,46,0.06)",
                boxShadow: a.unlocked ? "0 8px 20px rgba(168,141,104,0.35)" : undefined,
              }}
            >
              <Icon className="size-6" />
            </span>
            <b className="text-[13.5px]">{a.name}</b>
            <span className="text-[11.5px] leading-5 text-muted-foreground">{a.description}</span>
            {!a.unlocked && (
              <div className="mt-1 w-full">
                <Meter value={(a.progress / a.goal) * 100} />
                <span className="mt-1 block text-[11px] tabular-nums text-muted-foreground">
                  {fmt(a.progress)} / {fmt(a.goal)}
                </span>
              </div>
            )}
            {a.unlocked && <Chip tone="success">مُنجز</Chip>}
          </li>
        );
      })}
    </ul>
  );
}

function ContributionsTable({ memberId }: { memberId: string }) {
  const q = useContributions(memberId);
  if (q.isPending) return <Skeleton className="h-56" />;
  const rows = q.data ?? [];
  if (!rows.length)
    return (
      <EmptyState
        icon={Hourglass}
        title="لا ساعات معتمدة بعد"
        description="تُضاف الساعات هنا عند اعتماد المهام."
      />
    );
  return (
    <section className="qp-card overflow-hidden" aria-label="سجل المساهمات">
      <div className="qp-scroll-x">
        <table className="w-full min-w-[32rem] text-[13px]">
          <thead className="bg-white/40 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 text-start font-medium">
                التاريخ
              </th>
              <th scope="col" className="px-4 py-3 text-start font-medium">
                البيان
              </th>
              <th scope="col" className="px-4 py-3 text-start font-medium">
                الساعات
              </th>
              <th scope="col" className="px-4 py-3 text-start font-medium">
                النقاط
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-[var(--qp-line)]">
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                  {shortDate(r.date)}
                </td>
                <td className="px-4 py-3">
                  {r.taskId ? (
                    <Link
                      to="/portal/tasks/$id"
                      params={{ id: r.taskId }}
                      className="hover:text-primary"
                    >
                      {r.note}
                    </Link>
                  ) : (
                    r.note
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums">{fmt(r.hours)}</td>
                <td className="px-4 py-3 tabular-nums text-accent-strong">+{fmt(r.points)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ActivityList({ memberId }: { memberId: string }) {
  const q = useActivity(memberId);
  if (!q.data) return <Skeleton className="h-56" />;
  if (!q.data.length) return <EmptyState icon={TrendingUp} title="لا نشاط ظاهر" />;
  return (
    <Panel>
      <ol className="relative flex flex-col gap-4 ps-5 before:absolute before:inset-y-1 before:start-[5px] before:w-px before:bg-[var(--qp-line-strong)]">
        {q.data.map((a) => (
          <li key={a.id} className="relative">
            <span
              className={cn(
                "absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-[#eef3f1]",
                a.kind === "recognition"
                  ? "bg-accent"
                  : a.kind === "review"
                    ? "bg-[var(--qp-success)]"
                    : "bg-primary/70",
              )}
              aria-hidden
            />
            {a.link ? (
              <Link to={a.link} className="text-[13.5px] leading-6 hover:text-primary">
                {a.text}
              </Link>
            ) : (
              <p className="text-[13.5px] leading-6">{a.text}</p>
            )}
            <span className="block text-[11px] text-muted-foreground">{relativeTime(a.at)}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
