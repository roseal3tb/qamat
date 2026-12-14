/* سيناريوهات كاملة عبر الخدمات التجريبية — نفس القواعد التي يجب أن يطبقها الخادم */
import { beforeEach, describe, expect, it } from "vitest";
import { addDays, todayISO } from "./dates";
import { getDB, setMemoryDB } from "./mock/db";
import { DEMO_PASSWORD, createSeed } from "./mock/seed";
import { services } from "./services";

async function as(email: string) {
  await services.auth.signOut();
  await services.auth.signIn({ email, password: DEMO_PASSWORD, remember: false });
  return services.members.me();
}

beforeEach(async () => {
  setMemoryDB(createSeed());
  await services.auth.signOut();
});

describe("المصادقة", () => {
  it("ترفض كلمة مرور خاطئة وتقبل حساب العرض", async () => {
    await expect(
      services.auth.signIn({ email: "member@qamat.test", password: "wrong", remember: false }),
    ).rejects.toMatchObject({ code: "invalid_credentials" });
    const me = await as("member@qamat.test");
    expect(me.role).toBe("member");
  });

  it("تغيير كلمة المرور يحفظ بصمة لا نصًّا، والقديمة لا تعمل بعده", async () => {
    const me = await as("member@qamat.test");
    await services.auth.changePassword(DEMO_PASSWORD, "NewPass123");
    const cred = getDB().credentials[me.id]!;
    expect(cred.hash).not.toContain("NewPass123");
    expect(JSON.stringify(getDB())).not.toContain("NewPass123");
    await services.auth.signOut();
    await expect(
      services.auth.signIn({
        email: "member@qamat.test",
        password: DEMO_PASSWORD,
        remember: false,
      }),
    ).rejects.toBeTruthy();
    await services.auth.signIn({
      email: "member@qamat.test",
      password: "NewPass123",
      remember: false,
    });
  });

  it("رابط إعادة التعيين يعمل مرة واحدة", async () => {
    const { devLink } = await services.auth.requestPasswordReset("member@qamat.test");
    const token = new URL(devLink!, "http://x").searchParams.get("token")!;
    expect((await services.auth.verifyResetToken(token)).valid).toBe(true);
    await services.auth.resetPassword(token, "Reset2026x");
    expect((await services.auth.verifyResetToken(token)).valid).toBe(false);
    await services.auth.signIn({
      email: "member@qamat.test",
      password: "Reset2026x",
      remember: false,
    });
  });

  it("الحساب غير النشط لا يدخل", async () => {
    const m = getDB().members.find((x) => x.email === "member@qamat.test")!;
    m.status = "inactive";
    await expect(as("member@qamat.test")).rejects.toMatchObject({ code: "account_inactive" });
  });
});

describe("سير المهمة كاملًا", () => {
  it("إنشاء ← تسليم ← اعتماد: الساعات والنقاط ولوحة الصدارة والإشعارات تتحدث معًا", async () => {
    const member = await as("member@qamat.test");
    const before = await services.members.stats(member.id);
    const lead = await as("committee@qamat.test");
    const [id] = await services.tasks.create({
      title: "اختبار",
      description: "",
      departmentId: lead.departmentId!,
      committeeId: lead.committeeId,
      assigneeIds: [member.id],
      seats: null,
      deadline: addDays(todayISO(), 5),
      priority: "high",
      estimatedHours: 3,
      points: 60,
      attachments: [],
    });

    await as("member@qamat.test");
    expect(
      (await services.notifications.list()).some(
        (n) => n.type === "task_assigned" && n.link?.endsWith(id!),
      ),
    ).toBe(true);
    await services.tasks.start(id!);
    await services.tasks.updateProgress(id!, 60, "نصف الطريق");
    await services.tasks.submit(id!, {
      note: "تم",
      links: ["https://example.com/x"],
      attachments: [],
      requestedHours: 1,
    });
    await expect(
      services.tasks.review(id!, {
        decision: "approved",
        feedback: "",
        approvedHours: 4,
        awardedPoints: 80,
      }),
    ).rejects.toMatchObject({ code: "forbidden" });

    await as("committee@qamat.test");
    await services.tasks.review(id!, {
      decision: "approved",
      feedback: "ممتاز",
      approvedHours: 4,
      awardedPoints: 80,
    });

    await as("member@qamat.test");
    const t = (await services.tasks.get(id!))!;
    expect(t.status).toBe("completed");
    expect(t.approvedHours).toBe(4);
    expect(t.progress).toBe(100);
    const after = await services.members.stats(member.id);
    expect(after.points - before.points).toBe(80);
    expect(after.hours - before.hours).toBe(4);
    expect(after.completed - before.completed).toBe(1);
    const row = (await services.leaderboard.members(todayISO().slice(0, 7), "members")).find(
      (r) => r.isMe,
    )!;
    expect(row.points).toBe(after.monthPoints);
    expect((await services.notifications.list()).some((n) => n.type === "task_approved")).toBe(
      true,
    );
  });

  it("طلب التعديل يتطلب ملاحظة، والرفض يغلق المهمة دون ساعات", async () => {
    const lead = await as("committee@qamat.test");
    const member = getDB().members.find((m) => m.email === "member@qamat.test")!;
    const [id] = await services.tasks.create({
      title: "ب",
      description: "",
      departmentId: lead.departmentId!,
      committeeId: lead.committeeId,
      assigneeIds: [member.id],
      seats: null,
      deadline: addDays(todayISO(), 3),
      priority: "low",
      estimatedHours: 1,
      points: 20,
      attachments: [],
    });
    await as("member@qamat.test");
    await services.tasks.submit(id!, {
      note: "1",
      links: [],
      attachments: [],
      requestedHours: null,
    });
    await as("committee@qamat.test");
    await expect(
      services.tasks.review(id!, {
        decision: "changes_requested",
        feedback: "",
        approvedHours: 0,
        awardedPoints: 0,
      }),
    ).rejects.toMatchObject({ code: "validation" });
    await services.tasks.review(id!, {
      decision: "changes_requested",
      feedback: "أضف المصادر",
      approvedHours: 0,
      awardedPoints: 0,
    });
    await as("member@qamat.test");
    await services.tasks.submit(id!, {
      note: "2",
      links: [],
      attachments: [],
      requestedHours: null,
    });
    await as("committee@qamat.test");
    const ledgerBefore = getDB().ledger.length;
    await services.tasks.review(id!, {
      decision: "rejected",
      feedback: "خارج المطلوب",
      approvedHours: 0,
      awardedPoints: 0,
    });
    expect(getDB().tasks.find((t) => t.id === id)!.status).toBe("rejected");
    expect(getDB().ledger.length).toBe(ledgerBefore);
  });

  it("قائد اللجنة لا ينشئ مهام خارج لجنته، والعضو لا ينشئ أصلًا", async () => {
    const lead = await as("committee@qamat.test");
    const other = getDB().committees.find((c) => c.id !== lead.committeeId)!;
    await expect(
      services.tasks.create({
        title: "x",
        description: "",
        departmentId: other.departmentId,
        committeeId: other.id,
        assigneeIds: [],
        seats: 2,
        deadline: addDays(todayISO(), 3),
        priority: "low",
        estimatedHours: 1,
        points: 10,
        attachments: [],
      }),
    ).rejects.toMatchObject({ code: "forbidden" });
    const me = await as("member@qamat.test");
    await expect(
      services.tasks.create({
        title: "x",
        description: "",
        departmentId: me.departmentId!,
        committeeId: me.committeeId,
        assigneeIds: [],
        seats: 2,
        deadline: addDays(todayISO(), 3),
        priority: "low",
        estimatedHours: 1,
        points: 10,
        attachments: [],
      }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("استلام مهمة مفتوحة: نسخة للعضو، وتنقص المقاعد، ولا يستلمها مرتين", async () => {
    await as("member@qamat.test");
    const [pool] = await services.tasks.list({ scope: "open" });
    expect(pool).toBeTruthy();
    const seats = pool!.seats!;
    const mine = await services.tasks.claim(pool!.id);
    expect((await services.tasks.get(mine))!.assigneeId).toBe((await services.members.me()).id);
    expect(getDB().tasks.find((t) => t.id === pool!.id)!.seats).toBe(seats - 1);
    await expect(services.tasks.claim(pool!.id)).rejects.toMatchObject({ code: "already_claimed" });
  });

  it("العضو يرى مهامه والمفتوحة لإدارته فقط", async () => {
    const me = await as("member@qamat.test");
    const all = await services.tasks.list({ scope: "all" });
    expect(
      all.every(
        (t) =>
          t.assigneeId === me.id ||
          t.createdBy === me.id ||
          (t.assigneeId === null &&
            (t.committeeId
              ? t.committeeId === me.committeeId
              : t.departmentId === me.departmentId)),
      ),
    ).toBe(true);
  });
});

describe("الإدارة والنطاقات", () => {
  it("نائب الإدارة يوجّه الإعلانات لإدارته فقط", async () => {
    const dep = await as("deputy@qamat.test");
    await expect(
      services.announcements.save(null, {
        title: "عام",
        body: "نص",
        audience: { kind: "all", departmentIds: [], roles: [] },
        pinned: false,
        publish: "now",
      }),
    ).rejects.toMatchObject({ code: "forbidden" });
    const a = await services.announcements.save(null, {
      title: "للإدارة",
      body: "نص",
      audience: { kind: "departments", departmentIds: [dep.departmentId!], roles: [] },
      pinned: false,
      publish: "now",
    });
    expect(a.status).toBe("published");
    const outsider = getDB().members.find(
      (m) => m.departmentId && m.departmentId !== dep.departmentId,
    )!;
    expect(
      getDB().notifications.some((n) => n.memberId === outsider.id && n.body === "للإدارة"),
    ).toBe(false);
  });

  it("الإعلان المجدول يُنشر في موعده عبر المزامنة", async () => {
    const admin = await as("admin@qamat.test");
    const a = await services.announcements.save(null, {
      title: "لاحقًا",
      body: "نص",
      audience: { kind: "all", departmentIds: [], roles: [] },
      pinned: false,
      publish: new Date(Date.now() + 60_000).toISOString(),
    });
    expect(a.status).toBe("scheduled");
    getDB().announcements.find((x) => x.id === a.id)!.publishAt = new Date(
      Date.now() - 1000,
    ).toISOString();
    await services.notifications.sync();
    expect(getDB().announcements.find((x) => x.id === a.id)!.status).toBe("published");
    void admin;
  });

  it("قائد الإدارة لا يرفع دور أحد إلى «مشرف المبادرة»", async () => {
    const leader = await as("leader@qamat.test");
    const target = getDB().members.find(
      (m) => m.departmentId === leader.departmentId && m.role === "member",
    )!;
    await expect(
      services.members.update(target.id, {
        fullName: target.fullName,
        email: target.email,
        gender: target.gender,
        role: "admin",
        position: target.position,
        departmentId: target.departmentId,
        committeeId: target.committeeId,
        status: target.status,
        joinedAt: target.joinedAt,
      }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("سجلات التكريم: لا يُستبدل شهر موجود، والسجل الرسمي لا يُعدّل", async () => {
    await as("admin@qamat.test");
    const official = getDB().recognitionPeriods.find((p) => p.origin === "official")!;
    await expect(services.recognition.createPeriod(official.month)).rejects.toMatchObject({
      code: "validation",
    });
    await expect(
      services.recognition.addEntry(official.id, {
        kind: "member",
        memberId: null,
        departmentId: null,
        name: "x",
        title: "x",
        citation: "",
      }),
    ).rejects.toMatchObject({ code: "forbidden" });
    const p = await services.recognition.createPeriod("2030-01");
    expect(p.status).toBe("draft");
    expect(getDB().recognitionPeriods.find((x) => x.id === official.id)!.status).toBe("published");
  });

  it("التصدير يتطلب صلاحية، ونطاق قائد الإدارة يقتصر على إدارته", async () => {
    await as("member@qamat.test");
    await expect(services.reports.dataset("members")).rejects.toMatchObject({ code: "forbidden" });
    const leader = await as("leader@qamat.test");
    const rows = await services.reports.dataset("members");
    expect(rows.length).toBe(
      getDB().members.filter((m) => m.departmentId === leader.departmentId).length,
    );
  });

  it("المستويات: خمسة بالضبط، والتعديل لقائد المبادرة فقط", async () => {
    await as("admin@qamat.test");
    const levels = getDB().settings.rankLevels;
    await expect(services.settings.updateRankLevels(levels)).rejects.toMatchObject({
      code: "forbidden",
    });
    await as("super@qamat.test");
    await expect(services.settings.updateRankLevels(levels.slice(0, 4))).rejects.toMatchObject({
      code: "validation",
    });
    await services.settings.updateRankLevels(levels.map((l) => ({ ...l, name: `${l.name}!` })));
    expect(getDB().settings.rankLevels[0]!.name.endsWith("!")).toBe(true);
  });

  it("البيانات التجريبية متسقة: كل مهمة مسندة لعضو موجود، وكل سجل ساعات لمهمة مكتملة", () => {
    const db = getDB();
    const ids = new Set(db.members.map((m) => m.id));
    expect(db.tasks.every((t) => !t.assigneeId || ids.has(t.assigneeId))).toBe(true);
    for (const e of db.ledger) {
      const t = db.tasks.find((x) => x.id === e.taskId);
      expect(t?.status).toBe("completed");
      expect(t?.approvedHours).toBe(e.hours);
    }
    expect(db.tasks.some((t) => t.history.some((h) => new Date(h.at).getTime() > Date.now()))).toBe(
      false,
    );
  });
});
