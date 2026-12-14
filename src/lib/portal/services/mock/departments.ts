import { currentMonth, monthEnd, monthStart } from "../../dates";
import { PortalError } from "../../errors";
import { audit, getDB, mutate, newId, nowISO } from "../../mock/db";
import { canManageDepartment, hasPermission } from "../../permissions";
import { departmentStats, monthlySeries } from "../../rules";
import type { Department, Member } from "../../types";
import type { DepartmentsService } from "../contracts";
import { actor, clone, pause, requirePermission, rolePerms, today } from "./core";

const ROLE_POSITION = (m: Member, deptName: string, kind: "leader" | "deputy") =>
  `${kind === "leader" ? (m.gender === "m" ? "قائد" : m.gender === "f" ? "قائدة" : "قائد") : m.gender === "m" ? "نائب" : m.gender === "f" ? "نائبة" : "نائب"} ${deptName}`;

export const mockDepartments: DepartmentsService = {
  async list(includeArchived = false) {
    await pause(0.5);
    const db = getDB();
    actor(db);
    return clone(db.departments.filter((d) => includeArchived || !d.archived));
  },

  async committees() {
    await pause(0.4);
    const db = getDB();
    actor(db);
    return clone(db.committees.filter((c) => !c.archived));
  },

  async get(id) {
    await pause(0.5);
    const db = getDB();
    actor(db);
    const d = db.departments.find((x) => x.id === id);
    return d ? clone(d) : null;
  },

  async create(input) {
    await pause(1.1);
    return mutate((db) => {
      const me = actor(db);
      requirePermission(me, "departments.manage", db);
      if (db.departments.some((d) => d.name === input.name.trim()))
        throw new PortalError("validation", "توجد إدارة بنفس الاسم");
      const d: Department = {
        id: newId("d"),
        name: input.name.trim(),
        description: input.description.trim(),
        tint: input.tint,
        icon: input.icon,
        leaderId: null,
        deputyId: null,
        archived: false,
        source: "created",
        createdAt: nowISO(),
      };
      db.departments.push(d);
      audit(db, {
        actorId: me.id,
        action: "department_create",
        entity: "department",
        entityId: d.id,
        summary: `إنشاء ${d.name}`,
      });
      return clone(d);
    });
  },

  async update(id, input) {
    await pause(1.1);
    return mutate((db) => {
      const me = actor(db);
      const d = db.departments.find((x) => x.id === id);
      if (!d) throw new PortalError("not_found");
      if (!canManageDepartment(me, rolePerms(db), d)) throw new PortalError("forbidden");
      // قادة الإدارات يعدّلون الوصف فقط
      if (!hasPermission(me, "departments.manage", rolePerms(db)))
        d.description = input.description.trim();
      else
        Object.assign(d, {
          name: input.name.trim(),
          description: input.description.trim(),
          tint: input.tint,
          icon: input.icon,
        });
      audit(db, {
        actorId: me.id,
        action: "department_update",
        entity: "department",
        entityId: d.id,
        summary: `تعديل ${d.name}`,
      });
      return clone(d);
    });
  },

  async setArchived(id, archived) {
    await pause();
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "departments.manage", db);
      const d = db.departments.find((x) => x.id === id);
      if (!d) throw new PortalError("not_found");
      if (archived && db.members.some((m) => m.departmentId === id && m.status !== "archived"))
        throw new PortalError("validation", "انقل أعضاء الإدارة أولًا قبل أرشفتها");
      d.archived = archived;
      audit(db, {
        actorId: me.id,
        action: archived ? "department_archive" : "department_restore",
        entity: "department",
        entityId: id,
        summary: `${archived ? "أرشفة" : "استعادة"} ${d.name}`,
      });
    });
  },

  async setLeadership(id, leaderId, deputyId) {
    await pause(1.1);
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "departments.manage", db);
      const d = db.departments.find((x) => x.id === id);
      if (!d) throw new PortalError("not_found");
      if (leaderId && leaderId === deputyId)
        throw new PortalError("validation", "اختر شخصين مختلفين للقائد والنائب");
      const apply = (prevId: string | null, nextId: string | null, kind: "leader" | "deputy") => {
        if (prevId && prevId !== nextId) {
          const prev = db.members.find((m) => m.id === prevId);
          if (prev && prev.role === (kind === "leader" ? "dept_leader" : "dept_deputy")) {
            prev.role = "member";
            prev.position = prev.gender === "f" ? "عضوة" : "عضو";
          }
        }
        if (nextId) {
          const next = db.members.find((m) => m.id === nextId);
          if (!next) throw new PortalError("not_found");
          next.role = kind === "leader" ? "dept_leader" : "dept_deputy";
          next.departmentId = d.id;
          next.committeeId = null;
          next.position = ROLE_POSITION(next, d.name, kind);
          next.updatedAt = nowISO();
          for (const c of db.committees) {
            if (c.leaderId === next.id) c.leaderId = null;
            if (c.deputyId === next.id) c.deputyId = null;
          }
        }
      };
      apply(d.leaderId, leaderId, "leader");
      apply(d.deputyId, deputyId, "deputy");
      d.leaderId = leaderId;
      d.deputyId = deputyId;
      audit(db, {
        actorId: me.id,
        action: "department_leadership",
        entity: "department",
        entityId: id,
        summary: `تحديث قيادة ${d.name}`,
      });
    });
  },

  async saveCommittee(input) {
    await pause(1);
    return mutate((db) => {
      const me = actor(db);
      const d = db.departments.find((x) => x.id === input.departmentId);
      if (!d) throw new PortalError("not_found");
      if (!canManageDepartment(me, rolePerms(db), d)) throw new PortalError("forbidden");
      let c = input.id ? db.committees.find((x) => x.id === input.id) : undefined;
      if (!c) {
        c = {
          id: newId("c"),
          departmentId: d.id,
          name: input.name.trim(),
          description: input.description.trim(),
          leaderId: null,
          deputyId: null,
          archived: false,
          source: "created",
        };
        db.committees.push(c);
      } else Object.assign(c, { name: input.name.trim(), description: input.description.trim() });
      if (input.leaderId !== c.leaderId) {
        const prev = db.members.find((m) => m.id === c!.leaderId);
        if (prev && prev.role === "committee_leader") {
          prev.role = "member";
          prev.position = prev.gender === "f" ? "عضوة" : "عضو";
        }
        const next = db.members.find((m) => m.id === input.leaderId);
        if (next) {
          next.role = "committee_leader";
          next.departmentId = d.id;
          next.committeeId = c.id;
          next.position = `${next.gender === "f" ? "قائدة" : "قائد"} ${c.name}`;
        }
        c.leaderId = input.leaderId;
      }
      audit(db, {
        actorId: me.id,
        action: "committee_save",
        entity: "committee",
        entityId: c.id,
        summary: `حفظ ${c.name}`,
      });
      return clone(c);
    });
  },

  async assignMembers(id, memberIds, committeeId) {
    await pause(1);
    mutate((db) => {
      const me = actor(db);
      const d = db.departments.find((x) => x.id === id);
      if (!d) throw new PortalError("not_found");
      if (!canManageDepartment(me, rolePerms(db), d)) throw new PortalError("forbidden");
      if (committeeId && db.committees.find((c) => c.id === committeeId)?.departmentId !== id)
        throw new PortalError("validation", "اللجنة لا تتبع هذه الإدارة");
      let n = 0;
      for (const mid of memberIds) {
        const m = db.members.find((x) => x.id === mid);
        if (!m || m.role === "super_admin" || m.role === "admin") continue;
        // من خارج الإدارة: يتطلب صلاحية على مستوى المبادرة
        if (m.departmentId !== id && !hasPermission(me, "departments.manage", rolePerms(db)))
          continue;
        m.departmentId = id;
        m.committeeId = committeeId;
        m.updatedAt = nowISO();
        n++;
      }
      audit(db, {
        actorId: me.id,
        action: "department_members",
        entity: "department",
        entityId: id,
        summary: `نقل ${n} عضو إلى ${d.name}`,
      });
    });
  },

  async stats(id, month) {
    await pause(0.5);
    const db = getDB();
    actor(db);
    const d = db.departments.find((x) => x.id === id);
    if (!d) throw new PortalError("not_found");
    const key = month ?? currentMonth();
    return departmentStats({
      department: d,
      members: db.members,
      tasks: db.tasks,
      ledger: db.ledger,
      today: today(),
      from: month ? monthStart(key) : undefined,
      to: month ? monthEnd(key) : undefined,
    });
  },

  async monthly(id, months) {
    await pause(0.5);
    const db = getDB();
    actor(db);
    const ids = new Set(db.members.filter((m) => m.departmentId === id).map((m) => m.id));
    return monthlySeries(db.ledger, ids, months, today());
  },
};
