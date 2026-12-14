/* الإشعارات والإعلانات */
import { addDays, dueLabel } from "../../dates";
import { PortalError } from "../../errors";
import { audit, getDB, mutate, newId, nowISO, type PortalDB } from "../../mock/db";
import { canAnnounceTo, inAudience, scopeOf } from "../../permissions";
import type { Announcement } from "../../types";
import type { AnnouncementsService, NotificationsService } from "../contracts";
import { actor, clone, notify, pause, requirePermission, rolePerms, today } from "./core";

function publishTo(db: PortalDB, a: Announcement) {
  for (const m of db.members) {
    if (m.id === a.authorId || m.status === "archived" || !inAudience(m, a.audience)) continue;
    notify(db, m.id, "announcement", { title: a.title }, `/portal?announcement=${a.id}`);
  }
}

export const mockNotifications: NotificationsService = {
  async list() {
    await pause(0.5);
    const db = getDB();
    const me = actor(db);
    return clone(db.notifications.filter((n) => n.memberId === me.id));
  },

  async markRead(ids) {
    await pause(0.3);
    mutate((db) => {
      const me = actor(db);
      const at = nowISO();
      for (const n of db.notifications)
        if (n.memberId === me.id && !n.readAt && (ids === "all" || ids.includes(n.id)))
          n.readAt = at;
    });
  },

  async remove(ids) {
    await pause(0.4);
    mutate((db) => {
      const me = actor(db);
      db.notifications = db.notifications.filter(
        (n) => !(n.memberId === me.id && ids.includes(n.id)),
      );
    });
  },

  /** مهام مجدولة يُنفّذها الخادم لاحقًا: نشر الإعلانات المجدولة + تذكيرات المواعيد */
  async sync() {
    const db = getDB();
    const t0 = today();
    const due = db.announcements.filter(
      (a) =>
        a.status === "scheduled" && a.publishAt && new Date(a.publishAt).getTime() <= Date.now(),
    );
    const soon = db.tasks.filter(
      (t) =>
        t.assigneeId &&
        !t.archived &&
        ["new", "in_progress", "changes_requested"].includes(t.status) &&
        t.deadline >= t0 &&
        t.deadline <= addDays(t0, 2) &&
        !db.deadlineNotified.includes(`${t.id}:${t.deadline}`),
    );
    if (!due.length && !soon.length) return;
    mutate((d) => {
      for (const a of due) {
        const x = d.announcements.find((y) => y.id === a.id)!;
        x.status = "published";
        x.publishedAt = nowISO();
        publishTo(d, x);
      }
      for (const t of soon) {
        notify(
          d,
          t.assigneeId!,
          "deadline",
          { task: t.title, due: dueLabel(t.deadline, t0) },
          `/portal/tasks/${t.id}`,
        );
        d.deadlineNotified.push(`${t.id}:${t.deadline}`);
      }
      if (d.deadlineNotified.length > 2000) d.deadlineNotified = d.deadlineNotified.slice(-1000);
    });
  },
};

export const mockAnnouncements: AnnouncementsService = {
  async feed() {
    await pause(0.5);
    const db = getDB();
    const me = actor(db);
    return clone(
      db.announcements
        .filter(
          (a) => a.status === "published" && (a.authorId === me.id || inAudience(me, a.audience)),
        )
        .sort(
          (a, b) =>
            Number(b.pinned) - Number(a.pinned) ||
            (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""),
        ),
    );
  },

  async manage() {
    await pause();
    const db = getDB();
    const me = actor(db);
    requirePermission(me, "announcements.manage", db);
    const org = scopeOf(me.role) === "org";
    return clone(
      db.announcements
        .filter(
          (a) =>
            org ||
            a.authorId === me.id ||
            (a.audience.kind === "departments" &&
              !!me.departmentId &&
              a.audience.departmentIds.includes(me.departmentId)),
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  },

  async save(id, input) {
    await pause(1.2);
    return mutate((db) => {
      const me = actor(db);
      if (!canAnnounceTo(me, rolePerms(db), input.audience))
        throw new PortalError("forbidden", "يمكنك توجيه الإعلانات لإدارتك فقط");
      const isSchedule = input.publish !== "draft" && input.publish !== "now";
      if (isSchedule && new Date(input.publish).getTime() <= Date.now())
        throw new PortalError("validation", "اختر وقت نشر في المستقبل");
      let a = id ? db.announcements.find((x) => x.id === id) : undefined;
      if (id && !a) throw new PortalError("not_found");
      if (a && a.authorId !== me.id && scopeOf(me.role) !== "org")
        throw new PortalError("forbidden");
      const wasPublished = a?.status === "published";
      const status: Announcement["status"] =
        input.publish === "draft" ? "draft" : input.publish === "now" ? "published" : "scheduled";
      if (!a) {
        a = {
          id: newId("a"),
          title: "",
          body: "",
          audience: input.audience,
          status,
          pinned: false,
          publishAt: null,
          publishedAt: null,
          authorId: me.id,
          createdAt: nowISO(),
          updatedAt: nowISO(),
          source: "created",
        };
        db.announcements.unshift(a);
      }
      Object.assign(a, {
        title: input.title.trim(),
        body: input.body.trim(),
        audience: input.audience,
        pinned: input.pinned,
        status: wasPublished && status !== "draft" ? "published" : status,
        publishAt: isSchedule ? new Date(input.publish).toISOString() : null,
        publishedAt:
          status === "published"
            ? (a.publishedAt ?? nowISO())
            : wasPublished
              ? a.publishedAt
              : null,
        updatedAt: nowISO(),
      });
      if (status === "published" && !wasPublished) publishTo(db, a);
      audit(db, {
        actorId: me.id,
        action: `announcement_${a.status}`,
        entity: "announcement",
        entityId: a.id,
        summary: `${a.status === "published" ? "نشر" : a.status === "scheduled" ? "جدولة" : "حفظ مسودة"} «${a.title}»`,
      });
      return clone(a);
    });
  },

  async archive(id) {
    await pause();
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "announcements.manage", db);
      const a = db.announcements.find((x) => x.id === id);
      if (!a) throw new PortalError("not_found");
      if (a.authorId !== me.id && scopeOf(me.role) !== "org") throw new PortalError("forbidden");
      a.status = "archived";
      a.pinned = false;
      a.updatedAt = nowISO();
      audit(db, {
        actorId: me.id,
        action: "announcement_archive",
        entity: "announcement",
        entityId: id,
        summary: `أرشفة «${a.title}»`,
      });
    });
  },

  async remove(id) {
    await pause();
    mutate((db) => {
      const me = actor(db);
      requirePermission(me, "announcements.manage", db);
      const a = db.announcements.find((x) => x.id === id);
      if (!a) throw new PortalError("not_found");
      if (a.authorId !== me.id && scopeOf(me.role) !== "org") throw new PortalError("forbidden");
      if (a.status === "published")
        throw new PortalError("validation", "أرشف الإعلان المنشور بدل حذفه");
      db.announcements = db.announcements.filter((x) => x.id !== id);
      audit(db, {
        actorId: me.id,
        action: "announcement_delete",
        entity: "announcement",
        entityId: id,
        summary: `حذف «${a.title}»`,
      });
    });
  },
};
