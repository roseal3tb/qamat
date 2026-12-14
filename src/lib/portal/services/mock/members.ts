import { PortalError } from "../../errors";
import { audit, getDB, mutate, newId, nowISO, type PortalDB } from "../../mock/db";
import { blankMember } from "../../mock/seed";
import {
  canAssignRole,
  canManageMember,
  canViewMemberPrivate,
  canViewProfile,
  hasPermission,
  inScope,
  scopeOf,
} from "../../permissions";
import { achievementsFor, memberStats, monthlySeries } from "../../rules";
import type { ActivityItem, Member } from "../../types";
import type { MemberUpsert, MembersService } from "../contracts";
import { actor, clone, pause, requirePermission, rolePerms, today } from "./core";

/** يخفي ما لا يحق للمستخدم رؤيته حسب إعدادات الخصوصية والصلاحيات */
function sanitize(viewer: Member, m: Member, db: PortalDB): Member {
  const c = clone(m);
  const priv = canViewMemberPrivate(viewer, rolePerms(db), m);
  if (!priv && !m.privacy.showEmail) c.email = "";
  if (!canViewProfile(viewer, m)) {
    c.bio = "";
    c.skills = [];
    c.interests = [];
    c.links = {};
  }
  if (viewer.id !== m.id) {
    c.notificationPrefs = blankMember({ id: "x", fullName: "x", email: "x" }).notificationPrefs;
    c.appearance = blankMember({ id: "x", fullName: "x", email: "x" }).appearance;
  }
  return c;
}

export function statsVisibleTo(viewer: Member, target: Member, db: PortalDB = getDB()): boolean {
  return target.privacy.showStats || canViewMemberPrivate(viewer, rolePerms(db), target);
}

function validatePlacement(db: PortalDB, input: MemberUpsert) {
  if (input.departmentId && !db.departments.some((d) => d.id === input.departmentId))
    throw new PortalError("validation", "الإدارة غير موجودة");
  if (input.committeeId) {
    const c = db.committees.find((x) => x.id === input.committeeId);
    if (!c || c.departmentId !== input.departmentId)
      throw new PortalError("validation", "اللجنة لا تتبع الإدارة المختارة");
  }
}

/** يحافظ على اتساق قادة الإدارات واللجان مع أدوار الأعضاء */
function syncLeadership(db: PortalDB, m: Member) {
  for (const d of db.departments) {
    if (d.leaderId === m.id && (m.role !== "dept_leader" || m.departmentId !== d.id))
      d.leaderId = null;
    if (d.deputyId === m.id && (m.role !== "dept_deputy" || m.departmentId !== d.id))
      d.deputyId = null;
  }
  for (const c of db.committees) {
    if (
      (c.leaderId === m.id || c.deputyId === m.id) &&
      (m.role !== "committee_leader" || m.committeeId !== c.id)
    ) {
      if (c.leaderId === m.id) c.leaderId = null;
      if (c.deputyId === m.id) c.deputyId = null;
    }
  }
  const dept = db.departments.find((d) => d.id === m.departmentId);
  if (dept && m.role === "dept_leader" && !dept.leaderId) dept.leaderId = m.id;
  if (dept && m.role === "dept_deputy" && !dept.deputyId) dept.deputyId = m.id;
  const com = db.committees.find((c) => c.id === m.committeeId);
  if (com && m.role === "committee_leader" && !com.leaderId && com.deputyId !== m.id)
    com.leaderId = m.id;
}

function assertCanWrite(db: PortalDB, me: Member, input: MemberUpsert, existing: Member | null) {
  const rp = rolePerms(db);
  requirePermission(me, "members.manage", db);
  const target =
    existing ??
    ({
      ...blankMember({ id: "new", fullName: input.fullName, email: input.email }),
      ...input,
    } as Member);
  if (existing && !canManageMember(me, rp, existing)) throw new PortalError("forbidden");
  // الوجهة الجديدة يجب أن تكون ضمن نطاق المستخدم أيضًا
  if (
    scopeOf(me.role) !== "org" &&
    !inScope(me, { departmentId: input.departmentId, committeeId: input.committeeId })
  )
    throw new PortalError("forbidden", "لا يمكنك نقل عضو خارج نطاق إدارتك");
  const roleChanged = !existing || existing.role !== input.role;
  if (roleChanged && input.role !== "member" && !canAssignRole(me, rp, input.role))
    throw new PortalError("forbidden", "لا تملك صلاحية منح هذا الدور");
  if (
    existing &&
    roleChanged &&
    !hasPermission(me, "members.manage_roles", rp) &&
    input.role !== existing.role
  )
    throw new PortalError("forbidden", "تغيير الأدوار يتطلب صلاحية إضافية");
  void target;
  const dup = db.members.find(
    (m) => m.email.toLowerCase() === input.email.trim().toLowerCase() && m.id !== existing?.id,
  );
  if (dup) throw new PortalError("email_taken");
  validatePlacement(db, input);
}

export const mockMembers: MembersService = {
  async me() {
    return clone(actor());
  },

  async list(filter = {}) {
    await pause();
    const db = getDB();
    const me = actor(db);
    const q = filter.q?.trim();
    const canSeeArchived = hasPermission(me, "members.manage", rolePerms(db));
    return db.members
      .filter((m) => (filter.includeArchived && canSeeArchived ? true : m.status !== "archived"))
      .filter((m) => !q || m.fullName.includes(q) || m.position.includes(q))
      .filter((m) => !filter.departmentId || m.departmentId === filter.departmentId)
      .filter((m) => !filter.committeeId || m.committeeId === filter.committeeId)
      .filter((m) => !filter.role || m.role === filter.role)
      .filter((m) => !filter.status || m.status === filter.status)
      .map((m) => sanitize(me, m, db));
  },

  async get(id) {
    await pause(0.6);
    const db = getDB();
    const me = actor(db);
    const m = db.members.find((x) => x.id === id);
    if (!m) return null;
    if (m.status === "archived" && !hasPermission(me, "members.manage", rolePerms(db))) return null;
    return sanitize(me, m, db);
  },

  async updateProfile(patch) {
    await pause(1.4);
    return mutate((db) => {
      const me = actor(db);
      const m = db.members.find((x) => x.id === me.id)!;
      m.fullName = patch.fullName.trim();
      m.bio = patch.bio.trim();
      m.skills = patch.skills;
      m.interests = patch.interests;
      m.links = Object.fromEntries(
        Object.entries(patch.links).filter(([, v]) => !!v && String(v).trim()),
      );
      if (patch.avatar !== undefined) m.avatar = patch.avatar;
      m.updatedAt = nowISO();
      audit(db, {
        actorId: me.id,
        action: "profile_update",
        entity: "member",
        entityId: me.id,
        summary: "تحديث الملف الشخصي",
      });
      return clone(m);
    });
  },

  async updatePreferences(patch) {
    await pause(0.8);
    return mutate((db) => {
      const me = actor(db);
      const m = db.members.find((x) => x.id === me.id)!;
      if (patch.privacy) m.privacy = patch.privacy;
      if (patch.notificationPrefs) m.notificationPrefs = patch.notificationPrefs;
      if (patch.appearance) m.appearance = patch.appearance;
      m.updatedAt = nowISO();
      return clone(m);
    });
  },

  async create(input) {
    await pause(1.2);
    return mutate((db) => {
      const me = actor(db);
      assertCanWrite(db, me, input, null);
      const m = blankMember({
        id: newId("m"),
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        gender: input.gender,
        role: input.role,
        position: input.position.trim(),
        departmentId: input.departmentId,
        committeeId: input.committeeId,
        status: input.status,
        joinedAt: input.joinedAt,
        source: "created",
      });
      db.members.push(m);
      syncLeadership(db, m);
      audit(db, {
        actorId: me.id,
        action: "member_create",
        entity: "member",
        entityId: m.id,
        summary: `إضافة العضو ${m.fullName}`,
      });
      return clone(m);
    });
  },

  async update(id, input) {
    await pause(1.2);
    return mutate((db) => {
      const me = actor(db);
      const m = db.members.find((x) => x.id === id);
      if (!m) throw new PortalError("not_found");
      assertCanWrite(db, me, input, m);
      const changes: string[] = [];
      if (m.role !== input.role) changes.push("الدور");
      if (m.departmentId !== input.departmentId || m.committeeId !== input.committeeId)
        changes.push("الإدارة/اللجنة");
      if (m.status !== input.status) changes.push("الحالة");
      Object.assign(m, {
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        gender: input.gender,
        role: input.role,
        position: input.position.trim(),
        departmentId: input.departmentId,
        committeeId: input.committeeId,
        status: input.status,
        joinedAt: input.joinedAt,
        archivedAt: input.status === "archived" ? (m.archivedAt ?? nowISO()) : null,
        updatedAt: nowISO(),
      });
      syncLeadership(db, m);
      audit(db, {
        actorId: me.id,
        action: "member_update",
        entity: "member",
        entityId: m.id,
        summary: `تعديل بيانات ${m.fullName}${changes.length ? ` (${changes.join("، ")})` : ""}`,
      });
      return clone(m);
    });
  },

  async setStatus(id, status) {
    await pause();
    mutate((db) => {
      const me = actor(db);
      const m = db.members.find((x) => x.id === id);
      if (!m) throw new PortalError("not_found");
      if (!canManageMember(me, rolePerms(db), m)) throw new PortalError("forbidden");
      m.status = status;
      m.archivedAt = status === "archived" ? nowISO() : null;
      m.updatedAt = nowISO();
      audit(db, {
        actorId: me.id,
        action: status === "archived" ? "member_archive" : "member_status",
        entity: "member",
        entityId: m.id,
        summary: `${status === "archived" ? "أرشفة" : "تغيير حالة"} ${m.fullName}`,
      });
    });
  },

  async importMembers(rows) {
    await pause(1.5);
    return mutate((db) => {
      const me = actor(db);
      requirePermission(me, "members.manage", db);
      const result = { created: 0, updated: 0, skipped: [] as { row: number; reason: string }[] };
      rows.forEach((input, i) => {
        try {
          const existing =
            db.members.find((m) => m.email.toLowerCase() === input.email.trim().toLowerCase()) ??
            null;
          assertCanWrite(db, me, input, existing);
          if (existing) {
            Object.assign(existing, {
              ...input,
              email: input.email.trim().toLowerCase(),
              updatedAt: nowISO(),
            });
            syncLeadership(db, existing);
            result.updated++;
          } else {
            const m = blankMember({
              id: newId("m"),
              ...input,
              email: input.email.trim().toLowerCase(),
              source: "created",
            });
            db.members.push(m);
            syncLeadership(db, m);
            result.created++;
          }
        } catch (e) {
          result.skipped.push({ row: i + 2, reason: e instanceof Error ? e.message : "غير صالح" });
        }
      });
      audit(db, {
        actorId: me.id,
        action: "member_import",
        entity: "data",
        entityId: null,
        summary: `استيراد أعضاء: ${result.created} جديد، ${result.updated} محدّث، ${result.skipped.length} متجاوز`,
      });
      return result;
    });
  },

  async stats(id) {
    await pause(0.6);
    const db = getDB();
    const me = actor(db);
    const m = db.members.find((x) => x.id === id);
    if (!m) throw new PortalError("not_found");
    if (!statsVisibleTo(me, m, db)) throw new PortalError("forbidden");
    return memberStats({
      member: m,
      members: db.members,
      tasks: db.tasks,
      ledger: db.ledger,
      levels: db.settings.rankLevels,
      today: today(),
    });
  },

  async monthly(id, months) {
    await pause(0.6);
    const db = getDB();
    const me = actor(db);
    const m = db.members.find((x) => x.id === id);
    if (!m) throw new PortalError("not_found");
    if (!statsVisibleTo(me, m, db)) throw new PortalError("forbidden");
    return monthlySeries(db.ledger, new Set([id]), months, today());
  },

  async activity(id) {
    await pause(0.6);
    const db = getDB();
    const me = actor(db);
    const m = db.members.find((x) => x.id === id);
    if (!m) throw new PortalError("not_found");
    if (me.id !== id && !canViewMemberPrivate(me, rolePerms(db), m) && !canViewProfile(me, m))
      return [];
    const items: ActivityItem[] = [];
    for (const t of db.tasks) {
      if (t.assigneeId !== id) continue;
      for (const e of t.history) {
        if (
          e.actorId !== id &&
          !["approved", "changes_requested", "rejected", "assigned"].includes(e.type)
        )
          continue;
        const text =
          e.type === "approved"
            ? `اعتُمدت مهمة «${t.title}»`
            : e.type === "changes_requested"
              ? `طُلب تعديل على «${t.title}»`
              : e.type === "rejected"
                ? `لم يُعتمد تسليم «${t.title}»`
                : e.type === "assigned"
                  ? `أُسندت مهمة «${t.title}»`
                  : e.type === "submitted"
                    ? `سلّم مهمة «${t.title}»`
                    : e.type === "claimed"
                      ? `استلم مهمة «${t.title}»`
                      : e.type === "progress"
                        ? `حدّث تقدّم «${t.title}»`
                        : `${e.text} · «${t.title}»`;
        items.push({
          id: e.id,
          at: e.at,
          text,
          link: `/portal/tasks/${t.id}`,
          kind:
            e.type === "approved" || e.type === "rejected" || e.type === "changes_requested"
              ? "review"
              : "task",
        });
      }
    }
    for (const c of db.comments)
      if (c.authorId === id) {
        const t = db.tasks.find((x) => x.id === c.taskId);
        if (
          t &&
          (t.assigneeId === me.id || me.id === id || canViewMemberPrivate(me, rolePerms(db), m))
        )
          items.push({
            id: c.id,
            at: c.at,
            text: `علّق على «${t.title}»`,
            link: `/portal/tasks/${t.id}`,
            kind: "comment",
          });
      }
    for (const e of db.recognitionEntries)
      if (e.memberId === id) {
        const p = db.recognitionPeriods.find((x) => x.id === e.periodId);
        if (p?.status === "published" && p.publishedAt)
          items.push({
            id: e.id,
            at: p.publishedAt,
            text: `ضمن متميزي ${p.label}`,
            link: `/portal/recognition/${e.id}`,
            kind: "recognition",
          });
      }
    return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40);
  },

  async achievements(id) {
    await pause(0.5);
    const db = getDB();
    const m = db.members.find((x) => x.id === id);
    if (!m) throw new PortalError("not_found");
    const recognized = db.recognitionEntries.some(
      (e) =>
        e.memberId === id &&
        db.recognitionPeriods.find((p) => p.id === e.periodId)?.status === "published",
    );
    return achievementsFor({
      member: m,
      tasks: db.tasks,
      ledger: db.ledger,
      commentsCount: db.comments.filter((c) => c.authorId === id).length,
      recognized,
    });
  },

  async contributions(id) {
    await pause(0.5);
    const db = getDB();
    const me = actor(db);
    const m = db.members.find((x) => x.id === id);
    if (!m) throw new PortalError("not_found");
    if (!statsVisibleTo(me, m, db)) throw new PortalError("forbidden");
    return db.ledger
      .filter((e) => e.memberId === id)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => ({
        id: e.id,
        date: e.date,
        hours: e.hours,
        points: e.points,
        note: e.note,
        taskId: e.taskId,
      }));
  },
};
