import { describe, expect, it } from "vitest";
import { DEFAULT_POINTS, DEFAULT_RANK_LEVELS, DEFAULT_ROLE_PERMISSIONS } from "./constants";
import { parseCSV, toCSV } from "./files";
import { blankMember } from "./mock/seed";
import {
  canAssignRole,
  canCreateTaskIn,
  canReviewTask,
  canViewProfile,
  hasPermission,
  inAudience,
} from "./permissions";
import {
  awardedPoints,
  buildDepartmentBoard,
  buildLeaderboard,
  effectiveStatus,
  fillTemplate,
  levelFor,
  levelProgress,
  nextLevelFor,
} from "./rules";
import type { ContributionEntry, Department, Member, Task } from "./types";

const rp = DEFAULT_ROLE_PERMISSIONS;

const member = (id: string, extra: Partial<Member> = {}): Member =>
  blankMember({ id, fullName: `عضو ${id}`, email: `${id}@t.test`, ...extra });

const task = (extra: Partial<Task>): Task => ({
  id: "t",
  title: "مهمة",
  description: "",
  departmentId: "ops",
  committeeId: "ops-a",
  assigneeId: "m1",
  seats: null,
  parentId: null,
  createdBy: "lead",
  createdAt: "2026-12-01T09:00:00Z",
  updatedAt: "2026-12-01T09:00:00Z",
  deadline: "2026-12-10",
  priority: "medium",
  status: "in_progress",
  progress: 40,
  estimatedHours: 3,
  approvedHours: null,
  points: 50,
  awardedPoints: null,
  attachments: [],
  submissions: [],
  reviews: [],
  history: [],
  completedAt: null,
  archived: false,
  source: "created",
  ...extra,
});

const entry = (memberId: string, points: number, date: string, hours = 1): ContributionEntry => ({
  id: `${memberId}-${date}-${points}`,
  memberId,
  taskId: null,
  hours,
  points,
  date,
  approvedBy: null,
  note: "",
  kind: "task",
});

describe("حالة المهمة", () => {
  it("تصبح «متأخرة» فقط إن فات الموعد ولم تُسلَّم", () => {
    expect(effectiveStatus(task({ status: "in_progress" }), "2026-12-11")).toBe("overdue");
    expect(effectiveStatus(task({ status: "new" }), "2026-12-11")).toBe("overdue");
    expect(effectiveStatus(task({ status: "in_review" }), "2026-12-11")).toBe("in_review");
    expect(effectiveStatus(task({ status: "completed" }), "2026-12-11")).toBe("completed");
    expect(effectiveStatus(task({ status: "in_progress" }), "2026-12-10")).toBe("in_progress");
  });
});

describe("النقاط والمستويات", () => {
  it("تحسب النقاط من الأولوية والساعات المعتمدة والالتزام بالموعد", () => {
    // عالية: 30 + 4×10 = 70 ± (10 مكافأة / 5 خصم)
    expect(awardedPoints("high", 4, true, DEFAULT_POINTS)).toBe(80);
    expect(awardedPoints("high", 4, false, DEFAULT_POINTS)).toBe(65);
    expect(
      awardedPoints("low", 0, false, {
        ...DEFAULT_POINTS,
        priorityBase: { ...DEFAULT_POINTS.priorityBase, low: 0 },
      }),
    ).toBe(0);
  });

  it("يحدد المستوى الحالي والتالي ونسبة التقدم", () => {
    expect(levelFor(0, DEFAULT_RANK_LEVELS).id).toBe("l1");
    expect(levelFor(250, DEFAULT_RANK_LEVELS).id).toBe("l3");
    expect(nextLevelFor(250, DEFAULT_RANK_LEVELS)?.id).toBe("l4");
    expect(nextLevelFor(5000, DEFAULT_RANK_LEVELS)).toBeNull();
    expect(levelProgress(250, DEFAULT_RANK_LEVELS)).toBe(50);
    expect(levelProgress(5000, DEFAULT_RANK_LEVELS)).toBe(100);
  });
});

describe("لوحة الصدارة", () => {
  const members = [
    member("a"),
    member("b", { privacy: { visibility: "members", showEmail: false, showStats: false } }),
    member("c"),
    member("lead", { role: "committee_leader" }),
    member("boss", { role: "super_admin" }),
  ];
  const ledger = [
    entry("a", 60, "2026-12-03"),
    entry("b", 90, "2026-12-04"),
    entry("c", 60, "2026-12-05"),
    entry("c", 10, "2026-11-20"),
    entry("lead", 40, "2026-12-02"),
    entry("boss", 500, "2026-12-01"),
  ];
  it("يرتّب بالنقاط ويحسم التعادل ويُخفي أرقام من اختار الخصوصية", () => {
    const rows = buildLeaderboard({
      members,
      ledger,
      month: "2026-12",
      board: "members",
      meId: "a",
      levels: DEFAULT_RANK_LEVELS,
    });
    expect(rows.map((r) => r.memberId)).toEqual(["b", "a", "c"]);
    expect(rows[0]!.points).toBeNull(); // b أخفى أرقامه
    expect(rows[1]!.isMe).toBe(true);
    expect(rows[1]!.points).toBe(60);
  });
  it("يفصل القادة عن الأعضاء ويُبقي قيادة المبادرة خارج المنافسة", () => {
    const leaders = buildLeaderboard({
      members,
      ledger,
      month: "2026-12",
      board: "leaders",
      meId: null,
      levels: DEFAULT_RANK_LEVELS,
    });
    expect(leaders.map((r) => r.memberId)).toEqual(["lead"]);
  });
  it("لا يعطي مركزًا لمن لا نقاط له في الشهر", () => {
    const rows = buildLeaderboard({
      members,
      ledger,
      month: "2026-10",
      board: "members",
      meId: null,
      levels: DEFAULT_RANK_LEVELS,
    });
    expect(rows.every((r) => r.rank === null)).toBe(true);
  });
  it("ترتيب الإدارات بمتوسط نقاط العضو", () => {
    const d = (id: string): Department => ({
      id,
      name: id,
      description: "",
      tint: "#000000",
      icon: "spark",
      leaderId: null,
      deputyId: null,
      archived: false,
      source: "created",
      createdAt: "",
    });
    const ms = [
      member("x1", { departmentId: "big" }),
      member("x2", { departmentId: "big" }),
      member("y1", { departmentId: "small" }),
    ];
    const rows = buildDepartmentBoard({
      departments: [d("big"), d("small")],
      members: ms,
      ledger: [
        entry("x1", 100, "2026-12-01"),
        entry("x2", 0, "2026-12-01"),
        entry("y1", 80, "2026-12-01"),
      ],
      month: "2026-12",
    });
    expect(rows[0]!.departmentId).toBe("small");
    expect(rows[1]!.points).toBe(100);
  });
});

describe("الصلاحيات", () => {
  const committeeLead = member("cl", {
    role: "committee_leader",
    departmentId: "ops",
    committeeId: "ops-a",
  });
  const deptLead = member("dl", { role: "dept_leader", departmentId: "ops" });
  const admin = member("ad", { role: "admin" });
  const plain = member("m1", { departmentId: "ops", committeeId: "ops-a" });

  it("العضو لا ينشئ مهام، وقائد اللجنة داخل لجنته فقط، وقائد الإدارة داخل إدارته", () => {
    expect(canCreateTaskIn(plain, rp, "ops", "ops-a")).toBe(false);
    expect(canCreateTaskIn(committeeLead, rp, "ops", "ops-a")).toBe(true);
    expect(canCreateTaskIn(committeeLead, rp, "ops", "ops-b")).toBe(false);
    expect(canCreateTaskIn(committeeLead, rp, "ops", null)).toBe(false);
    expect(canCreateTaskIn(deptLead, rp, "ops", null)).toBe(true);
    expect(canCreateTaskIn(deptLead, rp, "media", null)).toBe(false);
    expect(canCreateTaskIn(admin, rp, "media", null)).toBe(true);
  });

  it("لا أحد يراجع تسليمه بنفسه، والمراجعة ضمن النطاق", () => {
    expect(canReviewTask(committeeLead, rp, task({ assigneeId: "m1" }))).toBe(true);
    expect(canReviewTask(committeeLead, rp, task({ assigneeId: "cl" }))).toBe(false);
    expect(canReviewTask(committeeLead, rp, task({ committeeId: "ops-b", createdBy: "x" }))).toBe(
      false,
    );
    expect(canReviewTask(plain, rp, task({ assigneeId: "other" }))).toBe(false);
  });

  it("قائد المبادرة يملك كل الصلاحيات حتى لو أُفرغت المصفوفة", () => {
    const empty = { ...rp, super_admin: [] };
    expect(hasPermission(member("s", { role: "super_admin" }), "settings.manage", empty)).toBe(
      true,
    );
    expect(hasPermission(admin, "settings.manage", rp)).toBe(false);
  });

  it("لا يُمنح دور يساوي دور المانح أو يعلوه", () => {
    expect(canAssignRole(admin, rp, "dept_leader")).toBe(true);
    expect(canAssignRole(admin, rp, "admin")).toBe(false);
    expect(canAssignRole(admin, rp, "super_admin")).toBe(false);
    expect(canAssignRole(deptLead, rp, "committee_leader")).toBe(false); // لا يملك members.manage_roles افتراضيًا
  });

  it("إعدادات الخصوصية تحدد من يرى الملف الكامل", () => {
    const hidden = member("h", {
      departmentId: "hr",
      privacy: { visibility: "department", showEmail: false, showStats: true },
    });
    expect(canViewProfile(plain, hidden)).toBe(false);
    expect(canViewProfile(member("z", { departmentId: "hr" }), hidden)).toBe(true);
    expect(canViewProfile(admin, hidden)).toBe(true);
  });

  it("جمهور الإعلانات", () => {
    expect(inAudience(plain, { kind: "departments", departmentIds: ["ops"], roles: [] })).toBe(
      true,
    );
    expect(inAudience(plain, { kind: "roles", departmentIds: [], roles: ["dept_leader"] })).toBe(
      false,
    );
  });
});

describe("القوالب والملفات", () => {
  it("يستبدل متغيرات القالب ويترك غير المعروف", () => {
    expect(fillTemplate("+{points} نقطة · {task} {x}", { points: 20, task: "تصميم" })).toBe(
      "+20 نقطة · تصميم {x}",
    );
  });
  it("CSV: تصدير ثم قراءة يعيدان نفس القيم (مع الفواصل والاقتباس)", () => {
    const rows = [{ a: "قيمة, بفاصلة", b: 'اقتباس "داخلي"' }];
    const csv = toCSV(rows, [
      { key: "a", label: "a", value: (r) => r.a },
      { key: "b", label: "b", value: (r) => r.b },
    ]);
    expect(parseCSV(csv)).toEqual([
      ["a", "b"],
      ["قيمة, بفاصلة", 'اقتباس "داخلي"'],
    ]);
  });
});
