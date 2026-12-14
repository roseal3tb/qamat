import { MAX_ATTACHMENT_BYTES } from "../../constants";
import { shortDate } from "../../dates";
import { PortalError } from "../../errors";
import { resizeImage } from "../../files";
import { audit, getDB, mutate, newId, nowISO, type PortalDB } from "../../mock/db";
import {
  canClaimTask,
  canCreateTaskIn,
  canManageTask,
  canReviewTask,
  canViewTask,
  hasPermission,
  inScope,
  isOpenTaskFor,
} from "../../permissions";
import { sumLedger, submittedOnTime } from "../../rules";
import type { Attachment, Member, Task, TaskEvent } from "../../types";
import { commentSchema } from "../../validators";
import type { TasksService } from "../contracts";
import { actor, clone, memberById, notify, notifyLevelUp, pause, rolePerms, today } from "./core";

const URL_RE = /^https?:\/\/\S+\.\S+/i;

function event(actorId: string | null, type: TaskEvent["type"], text: string): TaskEvent {
  return { id: newId("e"), at: nowISO(), actorId, type, text };
}

function findTask(db: PortalDB, id: string): Task {
  const t = db.tasks.find((x) => x.id === id);
  if (!t) throw new PortalError("not_found");
  return t;
}

function mine(db: PortalDB, id: string): { me: Member; task: Task } {
  const me = actor(db);
  const task = findTask(db, id);
  if (task.assigneeId !== me.id) throw new PortalError("forbidden");
  if (task.archived) throw new PortalError("task_closed");
  return { me, task };
}

/** من يُبلَّغ بالتسليم: منشئ المهمة إن كان مراجعًا، وإلا قائد اللجنة أو الإدارة */
function reviewersOf(db: PortalDB, task: Task): string[] {
  const rp = rolePerms(db);
  const creator = memberById(db, task.createdBy);
  if (creator && canReviewTask(creator, rp, task)) return [creator.id];
  const c = db.committees.find((x) => x.id === task.committeeId);
  const d = db.departments.find((x) => x.id === task.departmentId);
  return [c?.leaderId, d?.leaderId, d?.deputyId].filter(
    (x): x is string => !!x && x !== task.assigneeId,
  );
}

const ACTIVE_STATUSES = new Set(["new", "in_progress", "changes_requested"]);

function validAssignee(
  db: PortalDB,
  m: Member | undefined,
  departmentId: string,
  committeeId: string | null,
) {
  if (!m || m.status === "archived" || m.status === "inactive") return false;
  if (m.departmentId !== departmentId) return false;
  return (
    !committeeId ||
    m.committeeId === committeeId ||
    m.role === "dept_leader" ||
    m.role === "dept_deputy"
  );
}

export const mockTasks: TasksService = {
  async list(query) {
    await pause();
    const db = getDB();
    const me = actor(db);
    const rp = rolePerms(db);
    const t0 = today();
    const q = query.q?.trim();
    return clone(
      db.tasks
        .filter((t) => query.includeArchived || !t.archived)
        .filter((t) => {
          switch (query.scope) {
            case "mine":
              return t.assigneeId === me.id;
            case "open":
              return isOpenTaskFor(me, t) && (t.seats ?? 0) > 0 && t.deadline >= t0;
            case "review":
              return t.status === "in_review" && canReviewTask(me, rp, t);
            case "managed":
              return (
                (canManageTask(me, rp, t) || canReviewTask(me, rp, t)) &&
                (inScope(me, t) || t.createdBy === me.id)
              );
            case "all":
              return canViewTask(me, rp, t);
          }
        })
        .filter((t) => !q || t.title.includes(q) || t.description.includes(q))
        .filter((t) => !query.departmentId || t.departmentId === query.departmentId)
        .filter((t) => !query.committeeId || t.committeeId === query.committeeId)
        .filter((t) => !query.assigneeId || t.assigneeId === query.assigneeId),
    );
  },

  async get(id) {
    await pause(0.6);
    const db = getDB();
    const me = actor(db);
    const t = db.tasks.find((x) => x.id === id);
    if (!t) return null;
    if (!canViewTask(me, rolePerms(db), t)) throw new PortalError("forbidden");
    return clone(t);
  },

  async create(input) {
    await pause(1.3);
    return mutate((db) => {
      const me = actor(db);
      const rp = rolePerms(db);
      if (!canCreateTaskIn(me, rp, input.departmentId, input.committeeId))
        throw new PortalError("forbidden");
      if (input.deadline < today())
        throw new PortalError("validation", "الموعد النهائي لا يمكن أن يكون في الماضي");
      if (
        input.committeeId &&
        db.committees.find((c) => c.id === input.committeeId)?.departmentId !== input.departmentId
      )
        throw new PortalError("validation", "اللجنة لا تتبع الإدارة المختارة");
      const base = {
        title: input.title.trim(),
        description: input.description.trim(),
        departmentId: input.departmentId,
        committeeId: input.committeeId,
        parentId: null,
        createdBy: me.id,
        createdAt: nowISO(),
        updatedAt: nowISO(),
        deadline: input.deadline,
        priority: input.priority,
        status: "new" as const,
        progress: 0,
        estimatedHours: input.estimatedHours,
        approvedHours: null,
        points: input.points,
        awardedPoints: null,
        attachments: input.attachments,
        submissions: [],
        reviews: [],
        completedAt: null,
        archived: false,
        source: "created" as const,
      };
      const ids: string[] = [];
      if (input.assigneeIds.length === 0) {
        const t: Task = {
          ...base,
          id: newId("t"),
          assigneeId: null,
          seats: Math.max(1, input.seats ?? 1),
          history: [event(me.id, "created", "أنشأ مهمة مفتوحة للاستلام")],
        };
        db.tasks.push(t);
        ids.push(t.id);
      } else {
        for (const aid of input.assigneeIds) {
          const m = memberById(db, aid);
          if (!validAssignee(db, m, input.departmentId, input.committeeId))
            throw new PortalError("validation", "أحد الأعضاء المختارين خارج الإدارة أو اللجنة");
          const t: Task = {
            ...base,
            id: newId("t"),
            assigneeId: aid,
            seats: null,
            history: [
              event(me.id, "created", "أنشأ المهمة"),
              event(me.id, "assigned", `أسندها إلى ${m!.fullName}`),
            ],
          };
          db.tasks.push(t);
          ids.push(t.id);
          notify(db, aid, "task_assigned", { task: t.title }, `/portal/tasks/${t.id}`);
        }
      }
      audit(db, {
        actorId: me.id,
        action: "task_create",
        entity: "task",
        entityId: ids[0] ?? null,
        summary: `إنشاء «${input.title.trim()}»${ids.length > 1 ? ` لـ ${ids.length} أعضاء` : ""}`,
      });
      return ids;
    });
  },

  async update(id, input) {
    await pause(1.1);
    return mutate((db) => {
      const me = actor(db);
      const t = findTask(db, id);
      if (!canManageTask(me, rolePerms(db), t)) throw new PortalError("forbidden");
      if (t.status === "completed" || t.status === "rejected") throw new PortalError("task_closed");
      const changes: string[] = [];
      if (t.deadline !== input.deadline) changes.push(`الموعد إلى ${shortDate(input.deadline)}`);
      if (t.priority !== input.priority) changes.push("الأولوية");
      if (t.title !== input.title.trim()) changes.push("العنوان");
      if (
        input.committeeId &&
        db.committees.find((c) => c.id === input.committeeId)?.departmentId !== t.departmentId
      )
        throw new PortalError("validation", "اللجنة لا تتبع إدارة المهمة");
      Object.assign(t, {
        title: input.title.trim(),
        description: input.description.trim(),
        deadline: input.deadline,
        priority: input.priority,
        estimatedHours: input.estimatedHours,
        points: input.points,
        committeeId: input.committeeId,
        updatedAt: nowISO(),
      });
      if (t.assigneeId !== input.assigneeId && t.assigneeId !== null) {
        const next = memberById(db, input.assigneeId);
        if (!input.assigneeId || !validAssignee(db, next, t.departmentId, null))
          throw new PortalError("validation", "العضو المختار خارج إدارة المهمة");
        t.assigneeId = input.assigneeId;
        t.status = "new";
        t.progress = 0;
        t.history.push(event(me.id, "assigned", `أعاد إسنادها إلى ${next!.fullName}`));
        notify(db, input.assigneeId, "task_assigned", { task: t.title }, `/portal/tasks/${t.id}`);
      }
      if (changes.length) t.history.push(event(me.id, "edited", `عدّل ${changes.join("، ")}`));
      audit(db, {
        actorId: me.id,
        action: "task_update",
        entity: "task",
        entityId: id,
        summary: `تعديل «${t.title}»`,
      });
      return clone(t);
    });
  },

  async claim(id) {
    await pause(1.1);
    return mutate((db) => {
      const me = actor(db);
      const pool = findTask(db, id);
      if (pool.assigneeId !== null) throw new PortalError("invalid_state");
      if (db.tasks.some((t) => t.parentId === id && t.assigneeId === me.id))
        throw new PortalError("already_claimed");
      if ((pool.seats ?? 0) <= 0) throw new PortalError("no_seats");
      if (!canClaimTask(me, pool, today())) throw new PortalError("forbidden");
      pool.seats = (pool.seats ?? 1) - 1;
      pool.history.push(event(me.id, "claimed", `استلمها ${me.fullName}`));
      const t: Task = {
        ...clone(pool),
        id: newId("t"),
        assigneeId: me.id,
        seats: null,
        parentId: pool.id,
        status: "in_progress",
        createdAt: nowISO(),
        updatedAt: nowISO(),
        history: [
          event(pool.createdBy, "created", "مهمة مفتوحة للاستلام"),
          event(me.id, "claimed", "استلم المهمة وبدأ العمل"),
        ],
      };
      db.tasks.push(t);
      audit(db, {
        actorId: me.id,
        action: "task_claim",
        entity: "task",
        entityId: t.id,
        summary: `استلام «${t.title}»`,
      });
      return t.id;
    });
  },

  async start(id) {
    await pause(0.7);
    mutate((db) => {
      const { me, task } = mine(db, id);
      if (task.status !== "new") throw new PortalError("invalid_state");
      task.status = "in_progress";
      task.progress = Math.max(task.progress, 5);
      task.updatedAt = nowISO();
      task.history.push(event(me.id, "started", "بدأ العمل على المهمة"));
    });
  },

  async updateProgress(id, progress, note) {
    await pause(0.8);
    mutate((db) => {
      const { me, task } = mine(db, id);
      if (!ACTIVE_STATUSES.has(task.status)) throw new PortalError("invalid_state");
      const p = Math.max(0, Math.min(100, Math.round(progress)));
      if (task.status === "new") task.status = "in_progress";
      task.progress = p;
      task.updatedAt = nowISO();
      task.history.push(
        event(me.id, "progress", `حدّث التقدم إلى ${p}%${note.trim() ? ` — ${note.trim()}` : ""}`),
      );
    });
  },

  async submit(id, input) {
    await pause(1.4);
    mutate((db) => {
      const { me, task } = mine(db, id);
      if (!ACTIVE_STATUSES.has(task.status)) throw new PortalError("invalid_state");
      const links = input.links.map((l) => l.trim()).filter(Boolean);
      if (links.some((l) => !URL_RE.test(l)))
        throw new PortalError("validation", "تحقق من الروابط المرفقة");
      if (!input.note.trim()) throw new PortalError("validation", "اكتب ملخصًا لما أنجزته");
      task.submissions.push({
        id: newId("s"),
        memberId: me.id,
        at: nowISO(),
        note: input.note.trim(),
        links,
        attachments: input.attachments,
        requestedHours:
          input.requestedHours && input.requestedHours > 0 ? input.requestedHours : null,
      });
      task.status = "in_review";
      task.progress = 100;
      task.updatedAt = nowISO();
      task.history.push(
        event(
          me.id,
          "submitted",
          task.submissions.length > 1 ? "أعاد التسليم بعد التعديل" : "سلّم المهمة للمراجعة",
        ),
      );
      for (const r of reviewersOf(db, task))
        notify(
          db,
          r,
          "task_submitted",
          { member: me.fullName, task: task.title },
          `/portal/tasks/${task.id}`,
        );
      audit(db, {
        actorId: me.id,
        action: "task_submit",
        entity: "task",
        entityId: id,
        summary: `تسليم «${task.title}»`,
      });
    });
  },

  async review(id, input) {
    await pause(1.4);
    mutate((db) => {
      const me = actor(db);
      const task = findTask(db, id);
      if (!canReviewTask(me, rolePerms(db), task)) throw new PortalError("forbidden");
      if (task.status !== "in_review") throw new PortalError("invalid_state");
      if (input.decision !== "approved" && input.feedback.trim().length < 3)
        throw new PortalError("validation", "اكتب ملاحظة توضّح المطلوب");
      const approved = input.decision === "approved";
      const hours = approved ? Math.max(0, Math.round(input.approvedHours * 2) / 2) : null;
      const pts = approved ? Math.max(0, Math.round(input.awardedPoints)) : null;
      task.reviews.push({
        id: newId("r"),
        reviewerId: me.id,
        at: nowISO(),
        decision: input.decision,
        feedback: input.feedback.trim(),
        approvedHours: hours,
        awardedPoints: pts,
      });
      task.updatedAt = nowISO();
      const assignee = task.assigneeId!;
      if (approved) {
        const before = sumLedger(db.ledger, assignee).points;
        task.status = "completed";
        task.approvedHours = hours;
        task.awardedPoints = pts;
        task.completedAt = nowISO();
        task.history.push(
          event(
            me.id,
            "approved",
            `اعتمد المهمة: ${hours} ساعة · ${pts} نقطة${submittedOnTime(task) ? " (في الموعد)" : ""}`,
          ),
        );
        db.ledger.push({
          id: newId("c"),
          memberId: assignee,
          taskId: task.id,
          hours: hours ?? 0,
          points: pts ?? 0,
          date: today(),
          approvedBy: me.id,
          note: task.title,
          kind: "task",
        });
        notify(
          db,
          assignee,
          "task_approved",
          { task: task.title, points: pts ?? 0, hours: hours ?? 0 },
          `/portal/tasks/${task.id}`,
        );
        notifyLevelUp(db, assignee, before);
      } else if (input.decision === "changes_requested") {
        task.status = "changes_requested";
        task.progress = Math.min(task.progress, 90);
        task.history.push(event(me.id, "changes_requested", "طلب تعديلات على التسليم"));
        notify(db, assignee, "changes_requested", { task: task.title }, `/portal/tasks/${task.id}`);
      } else {
        task.status = "rejected";
        task.completedAt = nowISO();
        task.history.push(event(me.id, "rejected", "رفض التسليم وأغلق المهمة"));
        notify(db, assignee, "task_rejected", { task: task.title }, `/portal/tasks/${task.id}`);
      }
      audit(db, {
        actorId: me.id,
        action: `task_${input.decision}`,
        entity: "task",
        entityId: id,
        summary: `${approved ? "اعتماد" : input.decision === "rejected" ? "رفض" : "طلب تعديل"} «${task.title}»`,
      });
    });
  },

  async setArchived(id, archived) {
    await pause();
    mutate((db) => {
      const me = actor(db);
      const t = findTask(db, id);
      if (!canManageTask(me, rolePerms(db), t)) throw new PortalError("forbidden");
      t.archived = archived;
      t.updatedAt = nowISO();
      t.history.push(
        event(
          me.id,
          archived ? "archived" : "restored",
          archived ? "أرشف المهمة" : "استعاد المهمة",
        ),
      );
      audit(db, {
        actorId: me.id,
        action: archived ? "task_archive" : "task_restore",
        entity: "task",
        entityId: id,
        summary: `${archived ? "أرشفة" : "استعادة"} «${t.title}»`,
      });
    });
  },

  async upload(file) {
    await pause(1.2);
    const me = actor();
    if (file.size > MAX_ATTACHMENT_BYTES)
      throw new PortalError("file_too_big", "الحد الأقصى للملف 10 ميجابايت");
    let previewUrl: string | null = null;
    if (/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      try {
        previewUrl = await resizeImage(file, 640, false, 0.72);
      } catch {
        previewUrl = null;
      }
    }
    const a: Attachment = {
      id: newId("f"),
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      previewUrl,
      uploadedAt: nowISO(),
      uploadedBy: me.id,
    };
    return a;
  },

  async comments(id) {
    await pause(0.5);
    const db = getDB();
    const me = actor(db);
    const t = findTask(db, id);
    if (!canViewTask(me, rolePerms(db), t)) throw new PortalError("forbidden");
    return clone(
      db.comments.filter((c) => c.taskId === id).sort((a, b) => a.at.localeCompare(b.at)),
    );
  },

  async addComment(id, body) {
    await pause(0.8);
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) throw new PortalError("validation", parsed.error.issues[0]?.message);
    mutate((db) => {
      const me = actor(db);
      const t = findTask(db, id);
      if (!canViewTask(me, rolePerms(db), t)) throw new PortalError("forbidden");
      db.comments.push({
        id: newId("k"),
        taskId: id,
        authorId: me.id,
        body: parsed.data,
        at: nowISO(),
      });
      const to = new Set([t.createdBy, t.assigneeId].filter((x): x is string => !!x));
      to.delete(me.id);
      to.forEach((mid) =>
        notify(
          db,
          mid,
          "comment",
          { member: me.fullName, comment: parsed.data.slice(0, 80) },
          `/portal/tasks/${id}`,
        ),
      );
    });
  },

  async deleteComment(commentId) {
    await pause(0.6);
    mutate((db) => {
      const me = actor(db);
      const c = db.comments.find((x) => x.id === commentId);
      if (!c) throw new PortalError("not_found");
      const t = db.tasks.find((x) => x.id === c.taskId);
      const allowed =
        c.authorId === me.id ||
        (!!t && canManageTask(me, rolePerms(db), t)) ||
        hasPermission(me, "settings.manage", rolePerms(db));
      if (!allowed) throw new PortalError("forbidden");
      db.comments = db.comments.filter((x) => x.id !== commentId);
    });
  },
};
