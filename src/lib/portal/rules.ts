/* =========================================================================
   قواعد العمل — دوال نقية (بلا تخزين ولا واجهة) لتسهل اختبارها ونقلها للخادم
   ========================================================================= */
import { addMonths, lastMonths, monthEnd, monthKey, monthShort, monthStart } from "./dates";
import { boardOf } from "./permissions";
import type {
  Achievement,
  Board,
  ContributionEntry,
  Department,
  DepartmentRow,
  DepartmentStats,
  EffectiveStatus,
  LeaderRow,
  Member,
  MemberStats,
  MonthlyPoint,
  PointsRules,
  Priority,
  RankLevel,
  Task,
} from "./types";

/* ----------------------------- حالة المهمة ----------------------------- */

const OPEN_STATUSES = new Set(["new", "in_progress", "changes_requested"]);

/** «متأخرة» حالة مشتقة: الموعد فات والمهمة لم تُسلَّم ولم تُغلق. */
export function effectiveStatus(
  task: Pick<Task, "status" | "deadline">,
  today: string,
): EffectiveStatus {
  if (OPEN_STATUSES.has(task.status) && task.deadline < today) return "overdue";
  return task.status;
}

export const isClosed = (t: Pick<Task, "status">) =>
  t.status === "completed" || t.status === "rejected";

/** هل كان آخر تسليم قبل الموعد النهائي (أو فيه)؟ */
export function submittedOnTime(task: Pick<Task, "submissions" | "deadline">): boolean {
  const last = task.submissions[task.submissions.length - 1];
  if (!last) return false;
  return last.at.slice(0, 10) <= task.deadline;
}

/* ----------------------------- النقاط والمستويات ----------------------------- */

export function defaultTaskPoints(priority: Priority, hours: number, rules: PointsRules): number {
  return Math.max(0, Math.round(rules.priorityBase[priority] + hours * rules.perApprovedHour));
}

/** النقاط المستحقة عند الاعتماد: أساس الأولوية + الساعات المعتمدة ± الالتزام بالموعد */
export function awardedPoints(
  priority: Priority,
  approvedHours: number,
  onTime: boolean,
  rules: PointsRules,
): number {
  const base = rules.priorityBase[priority] + approvedHours * rules.perApprovedHour;
  return Math.max(0, Math.round(base + (onTime ? rules.onTimeBonus : -rules.latePenalty)));
}

export function sortedLevels(levels: RankLevel[]): RankLevel[] {
  return [...levels].sort((a, b) => a.minPoints - b.minPoints);
}

export function levelFor(points: number, levels: RankLevel[]): RankLevel {
  const sorted = sortedLevels(levels);
  let current = sorted[0]!;
  for (const l of sorted) if (points >= l.minPoints) current = l;
  return current;
}

export function nextLevelFor(points: number, levels: RankLevel[]): RankLevel | null {
  return sortedLevels(levels).find((l) => l.minPoints > points) ?? null;
}

/** نسبة التقدم داخل المستوى الحالي (0–100) */
export function levelProgress(points: number, levels: RankLevel[]): number {
  const cur = levelFor(points, levels);
  const next = nextLevelFor(points, levels);
  if (!next) return 100;
  return Math.min(100, ((points - cur.minPoints) / (next.minPoints - cur.minPoints)) * 100);
}

/* ----------------------------- سجل المساهمات ----------------------------- */

export function inRange(date: string, from?: string, to?: string) {
  return (!from || date >= from) && (!to || date <= to);
}

export function sumLedger(
  ledger: ContributionEntry[],
  memberId: string,
  from?: string,
  to?: string,
): { hours: number; points: number; completed: number } {
  let hours = 0;
  let points = 0;
  let completed = 0;
  for (const e of ledger) {
    if (e.memberId !== memberId || !inRange(e.date, from, to)) continue;
    hours += e.hours;
    points += e.points;
    if (e.kind === "task") completed++;
  }
  return { hours: round1(hours), points, completed };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

/* ----------------------------- إحصائيات العضو ----------------------------- */

export function memberTaskCounts(tasks: Task[], memberId: string, today: string) {
  const mine = tasks.filter((t) => t.assigneeId === memberId && !t.archived);
  let completed = 0;
  let overdue = 0;
  let inReview = 0;
  let pending = 0;
  for (const t of mine) {
    const s = effectiveStatus(t, today);
    if (s === "completed") completed++;
    else if (s === "overdue") overdue++;
    else if (s === "in_review") inReview++;
    else if (s !== "rejected") pending++;
  }
  const assigned = mine.length;
  const decided = mine.filter((t) => t.status !== "rejected").length;
  return {
    assigned,
    completed,
    overdue,
    inReview,
    pending,
    completionRate: decided ? Math.round((completed / decided) * 100) : 0,
  };
}

export function memberStats(input: {
  member: Member;
  members: Member[];
  tasks: Task[];
  ledger: ContributionEntry[];
  levels: RankLevel[];
  today: string;
}): MemberStats {
  const { member, tasks, ledger, levels, today } = input;
  const counts = memberTaskCounts(tasks, member.id, today);
  const all = sumLedger(ledger, member.id);
  const month = monthKey(today);
  const m = sumLedger(ledger, member.id, monthStart(month), monthEnd(month));
  const board = boardOf(member.role);
  let monthRank: number | null = null;
  let boardSize = 0;
  if (board) {
    const rows = buildLeaderboard({
      members: input.members,
      ledger,
      month,
      board,
      meId: member.id,
      levels,
    });
    boardSize = rows.length;
    monthRank = rows.find((r) => r.isMe)?.rank ?? null;
  }
  return {
    ...counts,
    hours: all.hours,
    points: all.points,
    monthPoints: m.points,
    monthHours: m.hours,
    level: levelFor(all.points, levels),
    nextLevel: nextLevelFor(all.points, levels),
    monthRank,
    boardSize,
  };
}

export function monthlySeries(
  ledger: ContributionEntry[],
  memberIds: Set<string> | null,
  months: number,
  today: string,
): MonthlyPoint[] {
  return lastMonths(months, monthKey(today)).map((key) => {
    let points = 0;
    let hours = 0;
    let completed = 0;
    for (const e of ledger) {
      if (monthKey(e.date) !== key) continue;
      if (memberIds && !memberIds.has(e.memberId)) continue;
      points += e.points;
      hours += e.hours;
      if (e.kind === "task") completed++;
    }
    return { month: key, label: monthShort(key), points, hours: round1(hours), completed };
  });
}

/* ----------------------------- لوحة الصدارة ----------------------------- */

const eligible = (m: Member) => m.status === "active" || m.status === "on_leave";

export function buildLeaderboard(input: {
  members: Member[];
  ledger: ContributionEntry[];
  month: string;
  board: Board;
  meId: string | null;
  levels: RankLevel[];
}): LeaderRow[] {
  const { members, ledger, month, board, meId, levels } = input;
  const from = monthStart(month);
  const to = monthEnd(month);
  const rows = members
    .map((m, order) => ({ m, order }))
    .filter(({ m }) => eligible(m) && boardOf(m.role) === board)
    .map(({ m, order }) => ({
      m,
      order,
      period: sumLedger(ledger, m.id, from, to),
      total: sumLedger(ledger, m.id, undefined, to).points,
    }))
    // مركز واحد لكل شخص: التعادل يُحسم بالمهام المنجزة، ثم الساعات، ثم الترتيب في الهيكل
    .sort(
      (a, b) =>
        b.period.points - a.period.points ||
        b.period.completed - a.period.completed ||
        b.period.hours - a.period.hours ||
        a.order - b.order,
    );
  return rows.map((r, i) => {
    const visible = r.m.privacy.showStats || r.m.id === meId;
    return {
      rank: r.period.points > 0 ? i + 1 : null,
      memberId: r.m.id,
      fullName: r.m.fullName,
      avatar: r.m.avatar,
      departmentId: r.m.departmentId,
      position: r.m.position,
      points: visible ? r.period.points : null,
      hours: visible ? r.period.hours : null,
      completed: r.period.completed,
      level: levelFor(r.total, levels),
      isMe: r.m.id === meId,
    };
  });
}

/** ترتيب الإدارات بمتوسط نقاط العضو النشط — حتى لا تتفوق الإدارات الكبيرة بالحجم فقط. */
export function buildDepartmentBoard(input: {
  departments: Department[];
  members: Member[];
  ledger: ContributionEntry[];
  month: string;
}): DepartmentRow[] {
  const from = monthStart(input.month);
  const to = monthEnd(input.month);
  return input.departments
    .filter((d) => !d.archived)
    .map((d) => {
      const ms = input.members.filter((m) => m.departmentId === d.id && eligible(m));
      let points = 0;
      let hours = 0;
      let completed = 0;
      for (const m of ms) {
        const s = sumLedger(input.ledger, m.id, from, to);
        points += s.points;
        hours += s.hours;
        completed += s.completed;
      }
      return {
        rank: 0,
        departmentId: d.id,
        name: d.name,
        tint: d.tint,
        members: ms.length,
        points,
        hours: round1(hours),
        completed,
        average: ms.length ? Math.round(points / ms.length) : 0,
      };
    })
    .sort((a, b) => b.average - a.average || b.points - a.points)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

/** ترتيب العضو في كل شهر من الشهور الأخيرة */
export function rankHistory(input: {
  members: Member[];
  ledger: ContributionEntry[];
  member: Member;
  months: number;
  today: string;
  levels: RankLevel[];
}): { month: string; label: string; rank: number | null; points: number; size: number }[] {
  const board = boardOf(input.member.role);
  return lastMonths(input.months, monthKey(input.today)).map((key) => {
    if (!board) return { month: key, label: monthShort(key), rank: null, points: 0, size: 0 };
    const rows = buildLeaderboard({
      members: input.members,
      ledger: input.ledger,
      month: key,
      board,
      meId: input.member.id,
      levels: input.levels,
    });
    const me = rows.find((r) => r.isMe);
    return {
      month: key,
      label: monthShort(key),
      rank: me?.rank ?? null,
      points: me?.points ?? 0,
      size: rows.length,
    };
  });
}

export function previousMonth(key: string) {
  return addMonths(key, -1);
}

/* ----------------------------- الإدارات ----------------------------- */

export function departmentStats(input: {
  department: Department;
  members: Member[];
  tasks: Task[];
  ledger: ContributionEntry[];
  today: string;
  from?: string | undefined;
  to?: string | undefined;
}): DepartmentStats {
  const { department: d, today } = input;
  const ms = input.members.filter((m) => m.departmentId === d.id && m.status !== "archived");
  const ids = new Set(ms.map((m) => m.id));
  const tasks = input.tasks.filter((t) => t.departmentId === d.id && !t.archived && t.assigneeId);
  let active = 0;
  let completed = 0;
  let overdue = 0;
  let inReview = 0;
  for (const t of tasks) {
    const s = effectiveStatus(t, today);
    if (s === "completed") completed++;
    else if (s === "overdue") overdue++;
    else if (s === "in_review") inReview++;
    if (s === "new" || s === "in_progress" || s === "changes_requested" || s === "overdue")
      active++;
  }
  let hours = 0;
  let points = 0;
  for (const e of input.ledger) {
    if (!ids.has(e.memberId) || !inRange(e.date, input.from, input.to)) continue;
    hours += e.hours;
    points += e.points;
  }
  const decided = tasks.filter((t) => t.status !== "rejected").length;
  return {
    departmentId: d.id,
    members: ms.length,
    activeMembers: ms.filter((m) => m.status === "active").length,
    activeTasks: active,
    completedTasks: completed,
    overdueTasks: overdue,
    inReview,
    hours: round1(hours),
    points,
    completionRate: decided ? Math.round((completed / decided) * 100) : 0,
  };
}

/* ----------------------------- الأوسمة ----------------------------- */

export function achievementsFor(input: {
  member: Member;
  tasks: Task[];
  ledger: ContributionEntry[];
  commentsCount: number;
  recognized: boolean;
}): Achievement[] {
  const { member, tasks, ledger } = input;
  const mine = tasks.filter((t) => t.assigneeId === member.id);
  const done = mine.filter((t) => t.status === "completed");
  const onTime = done.filter((t) => submittedOnTime(t)).length;
  const { hours } = sumLedger(ledger, member.id);
  const A = (
    id: string,
    name: string,
    description: string,
    icon: Achievement["icon"],
    progress: number,
    goal: number,
  ): Achievement => ({
    id,
    name,
    description,
    icon,
    progress: Math.min(progress, goal),
    goal,
    unlocked: progress >= goal,
  });
  return [
    A("first", "الخطوة الأولى", "أول مهمة معتمدة", "flag", done.length, 1),
    A("ontime", "في الموعد", "5 مهام سُلّمت قبل موعدها", "clock", onTime, 5),
    A("hours10", "عشر ساعات", "10 ساعات مساهمة معتمدة", "hourglass", Math.floor(hours), 10),
    A("impact", "صانع أثر", "10 مهام معتمدة", "award", done.length, 10),
    A("team", "روح الفريق", "10 تعليقات على المهام", "users", input.commentsCount, 10),
    A("hours50", "خمسون ساعة", "50 ساعة مساهمة معتمدة", "mountain", Math.floor(hours), 50),
    A("star", "قامة الشهر", "التكريم ضمن متميزي الشهر", "star", input.recognized ? 1 : 0, 1),
    A(
      "leader",
      "قيادة",
      "تكليف بدور قيادي في المبادرة",
      "crown",
      member.role !== "member" ? 1 : 0,
      1,
    ),
  ];
}

/* ----------------------------- القوالب ----------------------------- */

/** يستبدل {key} بالقيم — يُستخدم لقوالب الإشعارات والرسائل */
export function fillTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    k in vars ? String(vars[k as keyof typeof vars]) : `{${k}}`,
  );
}
