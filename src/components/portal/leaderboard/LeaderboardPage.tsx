/* لوحة الصدارة — الأعضاء · القادة · الإدارات (كل الترتيب محسوب من سجل المساهمات) */
import { Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Crown,
  FlaskConical,
  Medal,
  Search,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CHART_COLORS } from "@/lib/portal/constants";
import { currentMonth, monthLabel } from "@/lib/portal/dates";
import { boardOf } from "@/lib/portal/permissions";
import {
  useBoardMonths,
  useDepartmentBoard,
  useDirectory,
  useLeaderboard,
  useMemberStats,
  useRankHistory,
} from "@/lib/portal/queries";
import { levelProgress } from "@/lib/portal/rules";
import { usePerms } from "@/lib/portal/session";
import type { Board, DepartmentRow, LeaderRow } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { ChartFrame, HBarList, RankLine } from "../ui/charts";
import {
  Avatar,
  Card,
  EASE,
  EmptyState,
  ErrorState,
  LevelBadge,
  LevelGem,
  Meter,
  PButton,
  PageHeader,
  Panel,
  Segmented,
  Select,
  Skeleton,
  fmt,
} from "../ui/kit";

type BoardTab = Board | "departments";

export function LeaderboardPage({
  month: m,
  board: b,
}: {
  month?: string | undefined;
  board?: BoardTab | undefined;
}) {
  const { me, settings } = usePerms();
  const navigate = useNavigate();
  const myBoard = boardOf(me.role);
  const month = m ?? currentMonth();
  const board: BoardTab = b ?? myBoard ?? "members";
  const months = useBoardMonths();
  const set = (patch: { month?: string; board?: BoardTab }) =>
    void navigate({
      to: "/portal/leaderboard",
      search: { month: patch.month ?? month, board: patch.board ?? board },
      replace: true,
    });

  return (
    <div>
      <PageHeader
        title="لوحة الصدارة"
        subtitle="الترتيب الشهري حسب النقاط المعتمدة. الأعضاء في لوحة والقادة في لوحة، وقيادة المبادرة خارج المنافسة."
        actions={
          <Select
            label="الشهر"
            value={month}
            onChange={(v) => set({ month: v })}
            className="w-44"
            options={(months.data ?? [month]).map((k) => ({ value: k, label: monthLabel(k) }))}
          />
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          id="lb-board"
          label="اللوحة"
          value={board}
          onChange={(v) => set({ board: v })}
          options={[
            { value: "members", label: "الأعضاء", icon: Users },
            { value: "leaders", label: "القادة", icon: Crown },
            { value: "departments", label: "الإدارات", icon: Building2 },
          ]}
        />
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <FlaskConical className="size-3.5 text-accent-strong" /> نظام نقاط ومستويات تجريبي قابل
          للتعديل
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          {board === "departments" ? (
            <DepartmentsBoard month={month} />
          ) : (
            <MembersBoard month={month} board={board} />
          )}
        </div>
        <aside className="flex flex-col gap-5 lg:col-span-4">
          <MyRank month={month} myBoard={myBoard} />
          <Panel title="المستويات الخمسة" icon={Medal} description="تُحسب من مجموع النقاط المعتمدة">
            <ul className="flex flex-col gap-2">
              {[...settings.rankLevels]
                .sort((a, c) => c.minPoints - a.minPoints)
                .map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between rounded-xl px-2 py-1.5 hover:bg-white/50"
                  >
                    <span
                      className="flex items-center gap-2 text-[13px] font-medium"
                      style={{ color: l.color }}
                    >
                      <LevelGem color={l.color} className="size-3.5" /> {l.name}
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground" dir="ltr">
                      {fmt(l.minPoints)}+
                    </span>
                  </li>
                ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function MembersBoard({ month, board }: { month: string; board: Board }) {
  const lb = useLeaderboard(month, board);
  const { dir } = useDirectory();
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const rows = useMemo(() => lb.data ?? [], [lb.data]);
  const ranked = rows.filter((r) => r.rank !== null);
  const podium = useMemo(
    () => (!q.trim() && ranked.length >= 3 ? ranked.slice(0, 3) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, q],
  );
  const rest = useMemo(() => {
    const base = q.trim()
      ? rows.filter((r) => r.fullName.includes(q.trim()))
      : rows.filter((r) => !podium.includes(r));
    return all || q.trim() ? base : base.filter((r, i) => i < 15 || r.isMe);
  }, [rows, q, all, podium]);

  if (lb.isError) return <ErrorState onRetry={() => void lb.refetch()} />;
  return (
    <Card className="p-4 sm:p-6" aria-label={`لوحة ${board === "leaders" ? "القادة" : "الأعضاء"}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">
          {board === "leaders" ? "القادة" : "الأعضاء"} · {monthLabel(month)}
        </h2>
        <label className="relative w-full sm:w-56">
          <span className="sr-only">ابحث عن اسم</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن اسم"
            className="qp-input h-10 min-h-10 ps-10 text-sm"
          />
        </label>
      </div>
      {lb.isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-56" />
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Trophy} title="لا ترتيب لهذه اللوحة" />
      ) : (
        <>
          {podium.length === 3 && (
            <Podium rows={podium} deptName={(id) => dir?.department(id)?.name} />
          )}
          {!q.trim() && ranked.length === 0 && (
            <p className="qp-well mb-3 px-4 py-3 text-center text-[13px] leading-7 text-muted-foreground">
              لا نقاط معتمدة في هذا الشهر بعد — أول مهمة معتمدة تبدأ الترتيب.
            </p>
          )}
          <ol className="flex flex-col gap-1" aria-label="الترتيب الكامل">
            <AnimatePresence initial={false}>
              {rest.map((r, i) => (
                <motion.li
                  key={r.memberId}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: EASE, delay: Math.min(i, 12) * 0.02 }}
                >
                  <RankRow r={r} dept={dir?.department(r.departmentId)?.name} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
          {!all && !q.trim() && rows.length - podium.length > rest.length && (
            <PButton variant="secondary" className="mt-3 w-full" onClick={() => setAll(true)}>
              عرض الترتيب كاملًا ({fmt(rows.length)})
            </PButton>
          )}
        </>
      )}
    </Card>
  );
}

function RankRow({ r, dept }: { r: LeaderRow; dept: string | undefined }) {
  return (
    <Link
      to="/portal/community/$id"
      params={{ id: r.memberId }}
      className={cn(
        "flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors",
        r.isMe
          ? "border border-[rgba(168,141,104,0.4)] bg-[var(--qp-gold-soft)]"
          : "hover:bg-white/60",
      )}
    >
      <b className="w-7 shrink-0 text-center tabular-nums text-muted-foreground">{r.rank ?? "–"}</b>
      <Avatar name={r.fullName} src={r.avatar} size={38} />
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[13.5px]">
          {r.fullName}
          {r.isMe && <span className="ms-1.5 text-[11px] font-normal text-accent-strong">أنت</span>}
        </b>
        <span className="block truncate text-[11.5px] text-muted-foreground">
          {dept ?? "—"} · {fmt(r.completed)} مهام
        </span>
      </span>
      <LevelBadge level={r.level} size="sm" className="hidden sm:inline-flex" />
      <span className="w-16 shrink-0 text-end">
        <b className="block text-[13.5px] tabular-nums">
          {r.points !== null ? fmt(r.points) : "—"}
        </b>
        <span className="block text-[10.5px] text-muted-foreground">
          {r.points !== null ? `نقطة · ${fmt(r.hours ?? 0)} س` : "مخفي"}
        </span>
      </span>
    </Link>
  );
}

/** منصة المراكز الثلاثة — الأول في المنتصف */
function Podium({
  rows,
  deptName,
}: {
  rows: LeaderRow[];
  deptName: (id: string | null) => string | undefined;
}) {
  const order = [rows[1]!, rows[0]!, rows[2]!];
  const heights = [92, 124, 72];
  const medal = ["#a7b4b8", "#c9ab7e", "#b98a62"];
  return (
    <div
      className="relative mb-5 overflow-hidden rounded-[1.5rem] bg-[linear-gradient(180deg,rgba(255,255,255,0.55),rgba(255,255,255,0.15))] px-3 pt-8 sm:px-8"
      aria-label="المراكز الثلاثة الأولى"
    >
      <div
        aria-hidden
        className="qamat-glow pointer-events-none absolute left-1/2 top-0 size-72 -translate-x-1/2 -translate-y-1/3"
      />
      <div className="relative grid grid-cols-3 items-end gap-2 sm:gap-5">
        {order.map((r, i) => {
          const rank = r.rank ?? i + 1;
          return (
            <div key={r.memberId} className="flex flex-col items-center gap-2 text-center">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: EASE, delay: 0.25 + i * 0.08 }}
                className="relative flex flex-col items-center gap-1.5"
              >
                {rank === 1 && (
                  <motion.span
                    animate={{ y: [0, -3, 0] }}
                    transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
                    className="absolute -top-6"
                    aria-hidden
                  >
                    <Crown className="size-5 text-accent" />
                  </motion.span>
                )}
                <Avatar
                  name={r.fullName}
                  src={r.avatar}
                  size={rank === 1 ? 68 : 54}
                  ring={medal[rank - 1]}
                />
                <Link
                  to="/portal/community/$id"
                  params={{ id: r.memberId }}
                  className="line-clamp-1 text-[12.5px] font-semibold hover:text-primary sm:text-sm"
                >
                  {r.fullName}
                </Link>
                <span className="line-clamp-1 text-[10.5px] text-muted-foreground sm:text-[11.5px]">
                  {deptName(r.departmentId)}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums shadow-sm">
                  {r.points !== null ? `${fmt(r.points)} نقطة` : "—"}
                </span>
              </motion.div>
              <motion.div
                className="qp-podium-step grid w-full place-items-center border border-b-0"
                style={{
                  height: heights[i],
                  borderColor: rank === 1 ? "rgba(168,141,104,0.4)" : "var(--qp-line)",
                  background:
                    rank === 1
                      ? "linear-gradient(180deg, rgba(201,171,126,0.32), rgba(201,171,126,0.06))"
                      : "linear-gradient(180deg, rgba(25,71,76,0.09), rgba(25,71,76,0.02))",
                }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.7, ease: EASE, delay: i * 0.08 }}
              >
                <b
                  className={cn(
                    "text-3xl font-semibold",
                    rank === 1 ? "text-accent-strong" : "text-primary/70",
                  )}
                >
                  {rank}
                </b>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DepartmentsBoard({ month }: { month: string }) {
  const q = useDepartmentBoard(month);
  const { dir } = useDirectory();
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (!q.data || !dir) return <Skeleton className="h-96" />;
  const rows = q.data;
  const top = rows[0];
  // اللون يتبع الإدارة (ترتيبها الثابت في الهيكل) لا مركزها
  const colorOf = (r: DepartmentRow) =>
    CHART_COLORS[
      Math.max(
        0,
        dir.departments.findIndex((d) => d.id === r.departmentId),
      ) % CHART_COLORS.length
    ]!;
  return (
    <>
      {top && top.points > 0 && (
        <section className="qp-hero p-6">
          <div className="qp-hero-grid" aria-hidden />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#c9ab7e]">
                <Trophy className="size-4" /> الإدارة الأعلى أداءً · {monthLabel(month)}
              </span>
              <h2 className="mt-2 text-2xl font-semibold text-[#f7f4ed]">{top.name}</h2>
              <p className="mt-1 text-[13px] text-[rgba(242,237,226,0.75)]">
                {fmt(top.average)} نقطة لكل عضو · {fmt(top.points)} نقطة إجمالًا ·{" "}
                {fmt(top.completed)} مهمة معتمدة
              </p>
            </div>
            <Link to="/portal/community/departments/$id" params={{ id: top.departmentId }}>
              <PButton variant="gold" size="sm">
                صفحة الإدارة
              </PButton>
            </Link>
          </div>
        </section>
      )}
      <ChartFrame
        title="ترتيب الإدارات"
        description="حسب متوسط النقاط لكل عضو نشط — حتى لا يرجح الحجم وحده"
        columns={[
          "المركز",
          "الإدارة",
          "متوسط النقاط",
          "إجمالي النقاط",
          "الساعات",
          "المهام المعتمدة",
          "الأعضاء",
        ]}
        rows={rows.map((r) => [
          r.rank,
          r.name,
          r.average,
          r.points,
          r.hours,
          r.completed,
          r.members,
        ])}
      >
        <HBarList
          unit="نقطة/عضو"
          items={rows.map((r) => ({
            key: r.departmentId,
            label: `${r.rank}. ${r.name}`,
            value: r.average,
            color: colorOf(r),
            hint: `· ${fmt(r.members)} عضو`,
          }))}
        />
      </ChartFrame>
      <Card className="overflow-hidden p-0">
        <div className="qp-scroll-x">
          <table className="w-full min-w-[34rem] text-[13px]">
            <thead className="bg-white/40 text-xs text-muted-foreground">
              <tr>
                {["#", "الإدارة", "الأعضاء", "المهام المعتمدة", "الساعات", "النقاط", "المتوسط"].map(
                  (h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start font-medium">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.departmentId}
                  className="border-t border-[var(--qp-line)] hover:bg-white/50"
                >
                  <td className="px-4 py-3 font-semibold tabular-nums">{r.rank}</td>
                  <td className="px-4 py-3">
                    <Link
                      to="/portal/community/departments/$id"
                      params={{ id: r.departmentId }}
                      className="hover:text-primary"
                    >
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{fmt(r.members)}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt(r.completed)}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt(r.hours)}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt(r.points)}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-accent-strong">
                    {fmt(r.average)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function MyRank({ month, myBoard }: { month: string; myBoard: Board | null }) {
  const { me, settings } = usePerms();
  const lb = useLeaderboard(month, myBoard ?? "members");
  const stats = useMemberStats(me.id);
  const history = useRankHistory(6);
  const meRow = myBoard ? lb.data?.find((r) => r.isMe) : undefined;
  if (!myBoard)
    return (
      <Panel title="ترتيبك" icon={UserRound}>
        <p className="text-[13px] leading-7 text-muted-foreground">
          قيادة المبادرة خارج المنافسة. تابع أداء الإدارات والأعضاء من هنا ومن صفحة التقارير.
        </p>
      </Panel>
    );
  return (
    <>
      <section className="qp-card relative overflow-hidden p-5">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-1"
          style={{ background: stats.data?.level.color ?? "#a88d68" }}
        />
        <p className="text-[13px] text-muted-foreground">ترتيبك · {monthLabel(month)}</p>
        <div className="mt-1 flex items-baseline gap-2">
          {meRow?.rank ? (
            <>
              <b className="text-5xl font-semibold tabular-nums">#{meRow.rank}</b>
              <span className="text-sm text-muted-foreground">من {fmt(lb.data?.length ?? 0)}</span>
            </>
          ) : (
            <b className="text-xl font-semibold leading-9">لم تدخل ترتيب هذا الشهر</b>
          )}
        </div>
        <p className="mt-2 text-[13px]">
          رصيدك في الشهر: <b>{fmt(meRow?.points ?? 0)} نقطة</b> · {fmt(meRow?.hours ?? 0)} ساعة
        </p>
        {stats.data && (
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <LevelBadge level={stats.data.level} />
              <span className="text-xs text-muted-foreground">
                {fmt(stats.data.points)} نقطة إجمالًا
              </span>
            </div>
            <Meter
              value={levelProgress(stats.data.points, settings.rankLevels)}
              className="mt-3"
              label="التقدم للمستوى التالي"
            />
            <p className="mt-1.5 text-[11.5px] text-muted-foreground">
              {stats.data.nextLevel
                ? `${fmt(stats.data.nextLevel.minPoints - stats.data.points)} نقطة إلى «${stats.data.nextLevel.name}»`
                : "أعلى مستوى في قامات"}
            </p>
          </div>
        )}
        {!meRow?.rank && (
          <Link
            to="/portal/tasks"
            search={{ tab: "open" }}
            className="mt-3 inline-block text-[13px] font-medium text-accent-strong hover:underline"
          >
            أول مهمة معتمدة تُدخلك الترتيب — المهام المتاحة
          </Link>
        )}
      </section>
      <ChartFrame
        title="مسار ترتيبك"
        description="مركزك في آخر ستة أشهر (الأعلى أفضل)"
        columns={["الشهر", "المركز", "النقاط", "حجم اللوحة"]}
        rows={(history.data ?? []).map((h) => [h.label, h.rank ?? "—", h.points, h.size])}
      >
        {history.data ? (
          <RankLine data={history.data} />
        ) : (
          <div className="qp-skeleton h-[200px]" />
        )}
      </ChartFrame>
    </>
  );
}
