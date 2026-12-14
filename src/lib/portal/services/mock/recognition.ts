/* لوحة الصدارة والتكريم */
import { addMonths, currentMonth, monthKey, monthLabel, todayISO } from "../../dates";
import { PortalError } from "../../errors";
import { audit, getDB, mutate, newId, nowISO } from "../../mock/db";
import { hasPermission } from "../../permissions";
import { buildDepartmentBoard, buildLeaderboard, rankHistory } from "../../rules";
import type { RecognitionEntry } from "../../types";
import type { LeaderboardService, RecognitionService } from "../contracts";
import { actor, clone, notify, pause, requirePermission, rolePerms } from "./core";

const isManager = () => {
  const db = getDB();
  return hasPermission(actor(db), "recognition.manage", rolePerms(db));
};

export const mockLeaderboard: LeaderboardService = {
  async members(month, board) {
    await pause();
    const db = getDB();
    const me = actor(db);
    return buildLeaderboard({
      members: db.members,
      ledger: db.ledger,
      month,
      board,
      meId: me.id,
      levels: db.settings.rankLevels,
    });
  },

  async departments(month) {
    await pause();
    const db = getDB();
    actor(db);
    return buildDepartmentBoard({
      departments: db.departments,
      members: db.members,
      ledger: db.ledger,
      month,
    });
  },

  async history(months) {
    await pause(0.6);
    const db = getDB();
    const me = actor(db);
    return rankHistory({
      members: db.members,
      ledger: db.ledger,
      member: me,
      months,
      today: todayISO(),
      levels: db.settings.rankLevels,
    });
  },

  async months() {
    const db = getDB();
    const first = db.ledger.reduce((min, e) => (e.date < min ? e.date : min), todayISO());
    const out: string[] = [];
    for (let k = currentMonth(); k >= monthKey(first) && out.length < 24; k = addMonths(k, -1))
      out.push(k);
    return out;
  },
};

const code = (month: string) =>
  `QMT-${month.replace("-", "").slice(2)}-${Math.floor(1000 + Math.random() * 9000)}`;

export const mockRecognition: RecognitionService = {
  async periods() {
    await pause(0.5);
    const manager = isManager();
    return clone(
      getDB()
        .recognitionPeriods.filter((p) => manager || p.status === "published")
        .sort((a, b) => b.month.localeCompare(a.month)),
    );
  },

  async entries(periodId) {
    await pause(0.5);
    const db = getDB();
    const manager = isManager();
    const visible = new Set(
      db.recognitionPeriods.filter((p) => manager || p.status === "published").map((p) => p.id),
    );
    return clone(
      db.recognitionEntries.filter(
        (e) => visible.has(e.periodId) && (!periodId || e.periodId === periodId),
      ),
    );
  },

  async entry(id) {
    await pause(0.5);
    const db = getDB();
    const entry = db.recognitionEntries.find((e) => e.id === id);
    const period = entry && db.recognitionPeriods.find((p) => p.id === entry.periodId);
    if (!entry || !period) return null;
    if (period.status !== "published" && !isManager()) return null;
    return clone({ entry, period });
  },

  async createPeriod(month) {
    await pause(1);
    return mutate((db) => {
      const me = actor(db);
      requirePermission(me, "recognition.manage", db);
      if (!/^\d{4}-\d{2}$/.test(month)) throw new PortalError("validation", "اختر شهرًا صحيحًا");
      // كل شهر سجل مستقل — لا نستبدل فترات سابقة
      if (db.recognitionPeriods.some((p) => p.month === month))
        throw new PortalError("validation", "يوجد سجل لهذا الشهر مسبقًا، افتحه للتعديل");
      const p = {
        id: newId("rp"),
        month,
        label: monthLabel(month),
        status: "draft" as const,
        origin: "demo" as const,
        note: "أُنشئ داخل البوابة (وضع العرض التجريبي)",
        createdAt: nowISO(),
        publishedAt: null,
        createdBy: me.id,
      };
      db.recognitionPeriods.push(p);
      audit(db, {
        actorId: me.id,
        action: "recognition_period",
        entity: "recognition",
        entityId: p.id,
        summary: `إنشاء سجل تكريم ${p.label}`,
      });
      return clone(p);
    });
  },

  async addEntry(periodId, input) {
    await pause(0.9);
    return mutate((db) => {
      const me = actor(db);
      requirePermission(me, "recognition.manage", db);
      const p = db.recognitionPeriods.find((x) => x.id === periodId);
      if (!p) throw new PortalError("not_found");
      if (p.origin === "official")
        throw new PortalError("forbidden", "السجل الرسمي المنشور لا يُعدّل من البوابة");
      if (
        input.memberId &&
        db.recognitionEntries.some((e) => e.periodId === periodId && e.memberId === input.memberId)
      )
        throw new PortalError("validation", "هذا العضو مضاف مسبقًا لهذا الشهر");
      const m = db.members.find((x) => x.id === input.memberId);
      const e: RecognitionEntry = {
        id: newId("re"),
        periodId,
        kind: input.kind,
        memberId: input.memberId,
        departmentId: input.departmentId ?? m?.departmentId ?? null,
        name: input.name.trim(),
        title: input.title.trim(),
        citation: input.citation.trim(),
        gender: m?.gender ?? null,
        certificateCode: code(p.month),
      };
      db.recognitionEntries.push(e);
      audit(db, {
        actorId: me.id,
        action: "recognition_add",
        entity: "recognition",
        entityId: e.id,
        summary: `إضافة ${e.name} لمتميزي ${p.label}`,
      });
      return clone(e);
    });
  },

  async removeEntry(id) {
    await pause(0.7);
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "recognition.manage", db);
      const e = db.recognitionEntries.find((x) => x.id === id);
      if (!e) throw new PortalError("not_found");
      const p = db.recognitionPeriods.find((x) => x.id === e.periodId);
      if (p?.origin === "official")
        throw new PortalError("forbidden", "السجل الرسمي المنشور لا يُعدّل من البوابة");
      if (p?.status === "published")
        throw new PortalError("validation", "لا يمكن الحذف بعد النشر — السجل يبقى للأرشيف");
      db.recognitionEntries = db.recognitionEntries.filter((x) => x.id !== id);
      audit(db, {
        actorId: me.id,
        action: "recognition_remove",
        entity: "recognition",
        entityId: id,
        summary: `حذف ${e.name} من مسودة التكريم`,
      });
    });
  },

  async publish(periodId) {
    await pause(1.2);
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "recognition.manage", db);
      const p = db.recognitionPeriods.find((x) => x.id === periodId);
      if (!p) throw new PortalError("not_found");
      const entries = db.recognitionEntries.filter((e) => e.periodId === periodId);
      if (!entries.length)
        throw new PortalError("validation", "أضف متميزًا واحدًا على الأقل قبل النشر");
      p.status = "published";
      p.publishedAt = nowISO();
      for (const e of entries)
        if (e.memberId)
          notify(
            db,
            e.memberId,
            "recognition",
            { period: `متميزو ${p.label}` },
            `/portal/recognition/${e.id}`,
          );
      audit(db, {
        actorId: me.id,
        action: "recognition_publish",
        entity: "recognition",
        entityId: p.id,
        summary: `نشر متميزي ${p.label}`,
      });
    });
  },

  async suggest(periodId) {
    await pause(1);
    return mutate((db) => {
      const me = actor(db);
      requirePermission(me, "recognition.manage", db);
      const p = db.recognitionPeriods.find((x) => x.id === periodId);
      if (!p) throw new PortalError("not_found");
      if (p.status === "published") throw new PortalError("validation", "السجل منشور");
      const levels = db.settings.rankLevels;
      const have = new Set(
        db.recognitionEntries
          .filter((e) => e.periodId === periodId)
          .map((e) => e.memberId ?? e.departmentId),
      );
      let added = 0;
      const dept = buildDepartmentBoard({
        departments: db.departments,
        members: db.members,
        ledger: db.ledger,
        month: p.month,
      })[0];
      if (dept && dept.points > 0 && !have.has(dept.departmentId)) {
        db.recognitionEntries.push({
          id: newId("re"),
          periodId,
          kind: "department",
          memberId: null,
          departmentId: dept.departmentId,
          name: dept.name,
          title: "الإدارة المتميزة",
          citation: "أعلى متوسط نقاط للعضو خلال الشهر",
          gender: null,
          certificateCode: code(p.month),
        });
        added++;
      }
      for (const [board, n] of [
        ["leaders", 2],
        ["members", 4],
      ] as const) {
        const rows = buildLeaderboard({
          members: db.members,
          ledger: db.ledger,
          month: p.month,
          board,
          meId: null,
          levels,
        })
          .filter((r) => r.rank !== null)
          .slice(0, n);
        for (const r of rows) {
          if (have.has(r.memberId)) continue;
          const m = db.members.find((x) => x.id === r.memberId)!;
          db.recognitionEntries.push({
            id: newId("re"),
            periodId,
            kind:
              m.role === "dept_leader"
                ? "leader"
                : m.role === "dept_deputy"
                  ? "deputy"
                  : m.role === "committee_leader"
                    ? "committee_leader"
                    : "member",
            memberId: m.id,
            departmentId: m.departmentId,
            name: m.fullName,
            title: m.position,
            citation: `تقديرًا لعطائه المتميز خلال ${p.label}`,
            gender: m.gender,
            certificateCode: code(p.month),
          });
          added++;
        }
      }
      audit(db, {
        actorId: me.id,
        action: "recognition_suggest",
        entity: "recognition",
        entityId: periodId,
        summary: `اقتراح ${added} من لوحة الصدارة لـ ${p.label}`,
      });
      return added;
    });
  },
};
