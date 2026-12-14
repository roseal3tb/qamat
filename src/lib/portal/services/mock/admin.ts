/* الإعدادات، التقارير، المختبرات */
import { demoToolsEnabled } from "../../config";
import { MEMBERSHIP_LABEL, PRIORITY_LABEL, ROLE_LABEL, STATUS_LABEL } from "../../constants";
import { currentMonth, monthEnd, monthStart } from "../../dates";
import { PortalError } from "../../errors";
import { audit, getDB, mutate, replaceDB, resetDB, type PortalDB } from "../../mock/db";
import { canAnnounceTo, inAudience, scopeOf } from "../../permissions";
import {
  departmentStats,
  effectiveStatus,
  levelFor,
  memberTaskCounts,
  monthlySeries,
  round1,
  sortedLevels,
  sumLedger,
} from "../../rules";
import type { Member, PortalSettings } from "../../types";
import type { LabsService, ReportsService, SettingsService } from "../contracts";
import {
  actor,
  clone,
  pause,
  readSession,
  requirePermission,
  rolePerms,
  today,
  writeSession,
} from "./core";

function settingsOf(db: PortalDB): PortalSettings {
  return db.settings;
}

export const mockSettings: SettingsService = {
  async get() {
    await pause(0.3);
    return clone(settingsOf(getDB()));
  },

  async updateRankLevels(levels) {
    await pause(1);
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "settings.manage", db);
      const sorted = sortedLevels(levels);
      if (sorted.length !== 5)
        throw new PortalError("validation", "نظام المستويات يتكون من خمسة مستويات");
      if (sorted[0]!.minPoints !== 0)
        throw new PortalError("validation", "المستوى الأول يبدأ من صفر");
      if (new Set(sorted.map((l) => l.minPoints)).size !== sorted.length)
        throw new PortalError("validation", "لكل مستوى حد أدنى مختلف");
      if (sorted.some((l) => !l.name.trim()))
        throw new PortalError("validation", "اكتب اسم كل مستوى");
      db.settings.rankLevels = sorted.map((l) => ({ ...l, name: l.name.trim() }));
      db.settings.updatedAt = new Date().toISOString();
      audit(db, {
        actorId: me.id,
        action: "settings_levels",
        entity: "settings",
        entityId: null,
        summary: "تحديث نظام المستويات",
      });
    });
  },

  async updatePoints(rules) {
    await pause(1);
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "settings.manage", db);
      const values = [
        ...Object.values(rules.priorityBase),
        rules.perApprovedHour,
        rules.onTimeBonus,
        rules.latePenalty,
      ];
      if (values.some((v) => !Number.isFinite(v) || v < 0 || v > 500))
        throw new PortalError("validation", "القيم بين 0 و500");
      db.settings.points = clone(rules);
      db.settings.updatedAt = new Date().toISOString();
      audit(db, {
        actorId: me.id,
        action: "settings_points",
        entity: "settings",
        entityId: null,
        summary: "تحديث قواعد النقاط",
      });
    });
  },

  async updateRolePermissions(map) {
    await pause(1);
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "settings.manage", db);
      db.settings.rolePermissions = {
        ...clone(map),
        super_admin: db.settings.rolePermissions.super_admin,
      };
      db.settings.updatedAt = new Date().toISOString();
      audit(db, {
        actorId: me.id,
        action: "settings_permissions",
        entity: "settings",
        entityId: null,
        summary: "تحديث صلاحيات الأدوار",
      });
    });
  },

  async updateTemplates(input) {
    await pause(1);
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "settings.manage", db);
      if (input.messageTemplates.some((t) => !t.name.trim() || !t.body.trim()))
        throw new PortalError("validation", "لكل قالب اسم ونص");
      db.settings.messageTemplates = clone(input.messageTemplates);
      db.settings.notificationTemplates = clone(input.notificationTemplates);
      db.settings.updatedAt = new Date().toISOString();
      audit(db, {
        actorId: me.id,
        action: "settings_templates",
        entity: "settings",
        entityId: null,
        summary: "تحديث القوالب",
      });
    });
  },

  async exportBackup() {
    await pause(0.8);
    const db = getDB();
    const me = actor(db);
    requirePermission(me, "data.export", db);
    if (scopeOf(me.role) !== "org")
      throw new PortalError("forbidden", "النسخة الكاملة متاحة لقيادة المبادرة");
    mutate((d) =>
      audit(d, {
        actorId: me.id,
        action: "backup_export",
        entity: "data",
        entityId: null,
        summary: "تنزيل نسخة احتياطية كاملة",
      }),
    );
    // لا نصدّر بصمات كلمات المرور ولا رموز إعادة التعيين
    const { credentials: _c, resetTokens: _r, ...rest } = clone(getDB());
    void _c;
    void _r;
    return { ...rest, credentials: {}, resetTokens: [], exportedAt: new Date().toISOString() };
  },

  async restoreBackup(data) {
    await pause(1.4);
    const db = getDB();
    const me = actor(db);
    requirePermission(me, "data.import", db);
    const next = { ...(data as Record<string, unknown>) };
    delete next["exportedAt"];
    next["credentials"] = db.credentials;
    replaceDB(next);
    const session = readSession();
    if (session && !getDB().members.some((m) => m.id === session.memberId)) writeSession(null);
    mutate((d) =>
      audit(d, {
        actorId: me.id,
        action: "backup_restore",
        entity: "data",
        entityId: null,
        summary: "استعادة نسخة احتياطية",
      }),
    );
  },

  async resetDemo() {
    if (!demoToolsEnabled) throw new PortalError("forbidden");
    await pause(1.2);
    resetDB();
  },

  async sendAdminMessage(input) {
    await pause(1);
    return mutate((db) => {
      const me = actor(db);
      if (!canAnnounceTo(me, rolePerms(db), input.audience)) throw new PortalError("forbidden");
      let n = 0;
      for (const m of db.members) {
        if (m.id === me.id || m.status === "archived" || !inAudience(m, input.audience)) continue;
        if (m.notificationPrefs.inApp.admin === false) continue;
        db.notifications.unshift({
          id: `n${Date.now().toString(36)}${n}`,
          memberId: m.id,
          type: "admin",
          title: input.title.trim(),
          body: input.body.trim(),
          link: null,
          readAt: null,
          createdAt: new Date().toISOString(),
        });
        n++;
      }
      audit(db, {
        actorId: me.id,
        action: "admin_message",
        entity: "data",
        entityId: null,
        summary: `رسالة إدارية «${input.title.trim()}» إلى ${n} عضو`,
      });
      return n;
    });
  },
};

/* ----------------------------- التقارير ----------------------------- */

/** الأعضاء والمهام ضمن نطاق المستخدم: المبادرة كاملة، أو إدارته */
function scoped(db: PortalDB, me: Member) {
  const org = scopeOf(me.role) === "org";
  if (!org && !me.departmentId) throw new PortalError("forbidden");
  const deptIds = new Set(org ? db.departments.map((d) => d.id) : [me.departmentId!]);
  return {
    org,
    departments: db.departments.filter((d) => deptIds.has(d.id) && !d.archived),
    members: db.members.filter((m) => (org ? true : m.departmentId === me.departmentId)),
    tasks: db.tasks.filter((t) => deptIds.has(t.departmentId)),
  };
}

export const mockReports: ReportsService = {
  async overview(month) {
    await pause();
    const db = getDB();
    const me = actor(db);
    requirePermission(me, "admin.access", db);
    const s = scoped(db, me);
    const t0 = today();
    const key = month ?? currentMonth();
    const from = monthStart(key);
    const to = monthEnd(key);
    const live = s.members.filter((m) => m.status !== "archived");
    const ids = new Set(live.map((m) => m.id));
    const assigned = s.tasks.filter((t) => t.assigneeId && !t.archived);
    const counts = new Map<string, number>();
    for (const t of assigned) {
      const st = effectiveStatus(t, t0);
      counts.set(st, (counts.get(st) ?? 0) + 1);
    }
    let hours = 0;
    let points = 0;
    const contributors = new Set<string>();
    for (const e of db.ledger) {
      if (!ids.has(e.memberId) || e.date < from || e.date > to) continue;
      hours += e.hours;
      points += e.points;
      contributors.add(e.memberId);
    }
    const active = live.filter((m) => m.status === "active");
    return {
      members: live.length,
      activeMembers: active.length,
      departments: s.departments.length,
      pendingTasks:
        (counts.get("new") ?? 0) +
        (counts.get("in_progress") ?? 0) +
        (counts.get("changes_requested") ?? 0),
      inReview: counts.get("in_review") ?? 0,
      completedTasks: counts.get("completed") ?? 0,
      overdueTasks: counts.get("overdue") ?? 0,
      hours: round1(hours),
      points,
      engagement: active.length ? Math.round((contributors.size / active.length) * 100) : 0,
      monthly: monthlySeries(db.ledger, ids, 6, t0),
      byDepartment: s.departments.map((d) => ({
        ...departmentStats({
          department: d,
          members: db.members,
          tasks: db.tasks,
          ledger: db.ledger,
          today: t0,
          from,
          to,
        }),
        name: d.name,
        tint: d.tint,
      })),
      statusBreakdown: [...counts.entries()].map(([status, count]) => ({ status, count })),
    };
  },

  async members(month) {
    await pause();
    const db = getDB();
    const me = actor(db);
    requirePermission(me, "reports.view", db);
    const s = scoped(db, me);
    const key = month;
    const t0 = today();
    return s.members
      .filter((m) => m.status !== "archived")
      .map((m) => {
        const c = memberTaskCounts(db.tasks, m.id, t0);
        const period = key
          ? sumLedger(db.ledger, m.id, monthStart(key), monthEnd(key))
          : sumLedger(db.ledger, m.id);
        return {
          memberId: m.id,
          fullName: m.fullName,
          departmentId: m.departmentId,
          committeeId: m.committeeId,
          role: m.role,
          status: m.status,
          assigned: c.assigned,
          completed: c.completed,
          overdue: c.overdue,
          inReview: c.inReview,
          hours: period.hours,
          points: period.points,
          completionRate: c.completionRate,
          level: levelFor(sumLedger(db.ledger, m.id).points, db.settings.rankLevels).name,
        };
      });
  },

  async audit() {
    await pause();
    const db = getDB();
    const me = actor(db);
    requirePermission(me, "audit.view", db);
    return clone(db.audit);
  },

  async dataset(entity) {
    await pause(0.8);
    const db = getDB();
    const me = actor(db);
    requirePermission(me, "data.export", db);
    const s = scoped(db, me);
    const dept = (id: string | null) => db.departments.find((d) => d.id === id)?.name ?? "";
    const committee = (id: string | null) => db.committees.find((c) => c.id === id)?.name ?? "";
    const name = (id: string | null) => db.members.find((m) => m.id === id)?.fullName ?? "";
    const memberIds = new Set(s.members.map((m) => m.id));
    let rows: Record<string, unknown>[] = [];
    switch (entity) {
      case "members":
        rows = s.members.map((m) => ({
          id: m.id,
          الاسم: m.fullName,
          البريد: m.email,
          الدور: ROLE_LABEL[m.role],
          role: m.role,
          المنصب: m.position,
          الإدارة: dept(m.departmentId),
          departmentId: m.departmentId ?? "",
          اللجنة: committee(m.committeeId),
          committeeId: m.committeeId ?? "",
          الحالة: MEMBERSHIP_LABEL[m.status],
          status: m.status,
          تاريخ_الانضمام: m.joinedAt,
          المصدر: m.source,
        }));
        break;
      case "departments":
        rows = s.departments.map((d) => ({
          id: d.id,
          الإدارة: d.name,
          القائد: name(d.leaderId),
          النائب: name(d.deputyId),
          الوصف: d.description,
        }));
        break;
      case "tasks":
        rows = s.tasks.map((t) => ({
          id: t.id,
          العنوان: t.title,
          الإدارة: dept(t.departmentId),
          اللجنة: committee(t.committeeId),
          المكلّف: t.assigneeId ? name(t.assigneeId) : "مفتوحة",
          المنشئ: name(t.createdBy),
          الحالة: STATUS_LABEL[effectiveStatus(t, today())],
          الأولوية: PRIORITY_LABEL[t.priority],
          الموعد: t.deadline,
          التقدم: t.progress,
          الساعات_المقدرة: t.estimatedHours,
          الساعات_المعتمدة: t.approvedHours ?? "",
          النقاط: t.awardedPoints ?? t.points,
          مؤرشفة: t.archived ? "نعم" : "",
        }));
        break;
      case "contributions":
        rows = db.ledger
          .filter((e) => memberIds.has(e.memberId))
          .map((e) => ({
            id: e.id,
            العضو: name(e.memberId),
            التاريخ: e.date,
            الساعات: e.hours,
            النقاط: e.points,
            البيان: e.note,
            المعتمِد: name(e.approvedBy),
          }));
        break;
      case "announcements":
        rows = db.announcements.map((a) => ({
          id: a.id,
          العنوان: a.title,
          الحالة: a.status,
          الكاتب: name(a.authorId),
          النشر: a.publishedAt ?? a.publishAt ?? "",
        }));
        break;
      case "recognition":
        rows = db.recognitionEntries.map((e) => {
          const p = db.recognitionPeriods.find((x) => x.id === e.periodId);
          return {
            id: e.id,
            الشهر: p?.label ?? "",
            المصدر: p?.origin === "official" ? "رسمي" : "تجريبي",
            الاسم: e.name,
            الصفة: e.title,
            رمز_الشهادة: e.certificateCode,
          };
        });
        break;
      case "notifications":
        rows = db.notifications
          .filter((n) => memberIds.has(n.memberId))
          .slice(0, 1500)
          .map((n) => ({
            id: n.id,
            العضو: name(n.memberId),
            النوع: n.type,
            العنوان: n.title,
            التاريخ: n.createdAt,
            مقروء: n.readAt ? "نعم" : "",
          }));
        break;
    }
    mutate((d) =>
      audit(d, {
        actorId: me.id,
        action: "data_export",
        entity: "data",
        entityId: null,
        summary: `تصدير ${entity} (${rows.length} سجل)`,
      }),
    );
    return rows;
  },
};

/* ----------------------------- المختبرات ----------------------------- */

export const mockLabs: LabsService = {
  async list() {
    await pause(0.5);
    const db = getDB();
    const me = actor(db);
    return db.labs.map((l) => ({
      ...clone(l),
      interested: db.labInterests.some((i) => i.labId === l.id && i.memberId === me.id),
      interestCount: db.labInterests.filter((i) => i.labId === l.id).length,
    }));
  },

  async toggleInterest(id) {
    await pause(0.7);
    return mutate((db) => {
      const me = actor(db);
      if (!db.labs.some((l) => l.id === id)) throw new PortalError("not_found");
      const exists = db.labInterests.some((i) => i.labId === id && i.memberId === me.id);
      db.labInterests = exists
        ? db.labInterests.filter((i) => !(i.labId === id && i.memberId === me.id))
        : [...db.labInterests, { labId: id, memberId: me.id, at: new Date().toISOString() }];
      return !exists;
    });
  },
};
