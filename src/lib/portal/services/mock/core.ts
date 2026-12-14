/* مشترك بين الخدمات التجريبية: الجلسة، المستخدم الحالي، الإشعارات، وزمن الاستجابة */
import { STORAGE_KEYS, apiConfig } from "../../config";
import { todayISO } from "../../dates";
import { PortalError } from "../../errors";
import { getDB, newId, nowISO, type PortalDB } from "../../mock/db";
import { hasPermission, type RolePermissions } from "../../permissions";
import { fillTemplate, levelFor, sumLedger } from "../../rules";
import type { Member, NotificationType, Permission, Session } from "../../types";

/** يحاكي زمن الشبكة حتى تظهر حالات التحميل كما ستكون مع الخادم */
export function pause(scale = 1): Promise<void> {
  if (typeof window === "undefined" || import.meta.env?.MODE === "test") return Promise.resolve();
  const { min, max } = apiConfig.mockLatency;
  return new Promise((r) => setTimeout(r, (min + Math.random() * (max - min)) * scale));
}

/* ----------------------------- الجلسة ----------------------------- */

let memorySession: Session | null = null;

function stores(): Storage[] {
  if (typeof window === "undefined") return [];
  const out: Storage[] = [];
  try {
    out.push(window.localStorage);
  } catch {
    // غير متاح
  }
  try {
    out.push(window.sessionStorage);
  } catch {
    // غير متاح
  }
  return out;
}

export function readSession(): Session | null {
  for (const s of stores()) {
    try {
      const raw = s.getItem(STORAGE_KEYS.session);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Session;
      if (new Date(parsed.expiresAt).getTime() < Date.now()) {
        s.removeItem(STORAGE_KEYS.session);
        continue;
      }
      return parsed;
    } catch {
      // تجاهل
    }
  }
  return memorySession && new Date(memorySession.expiresAt).getTime() > Date.now()
    ? memorySession
    : null;
}

export function writeSession(session: Session | null) {
  memorySession = session;
  const [local, tab] = stores();
  for (const s of stores()) {
    try {
      s.removeItem(STORAGE_KEYS.session);
    } catch {
      // تجاهل
    }
  }
  if (!session) return;
  // «تذكرني» → localStorage (يبقى بعد إغلاق المتصفح) · بدونه → sessionStorage (ينتهي مع التبويب)
  const target = session.remember ? local : (tab ?? local);
  try {
    target?.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  } catch {
    // تجاهل
  }
}

/* ----------------------------- المستخدم الحالي ----------------------------- */

export function actor(db: PortalDB = getDB()): Member {
  const s = readSession();
  if (!s) throw new PortalError("not_signed_in");
  const m = db.members.find((x) => x.id === s.memberId);
  if (!m) throw new PortalError("not_signed_in");
  if (m.status === "archived" || m.status === "inactive") throw new PortalError("account_inactive");
  return m;
}

export const rolePerms = (db: PortalDB = getDB()): RolePermissions => db.settings.rolePermissions;

export function requirePermission(me: Member, perm: Permission, db: PortalDB = getDB()) {
  if (!hasPermission(me, perm, rolePerms(db))) throw new PortalError("forbidden");
}

export const today = () => todayISO();

export function memberById(db: PortalDB, id: string | null | undefined): Member | undefined {
  return id ? db.members.find((m) => m.id === id) : undefined;
}

/* ----------------------------- الإشعارات ----------------------------- */

/** يُنشئ إشعارًا من القوالب المعتمدة، ويحترم تفضيلات العضو. */
export function notify(
  db: PortalDB,
  memberId: string,
  type: NotificationType,
  vars: Record<string, string | number>,
  link: string | null,
) {
  const m = memberById(db, memberId);
  if (!m || m.status === "archived") return;
  if (m.notificationPrefs.inApp[type] === false) return;
  const tpl = db.settings.notificationTemplates[type];
  db.notifications.unshift({
    id: newId("n"),
    memberId,
    type,
    title: fillTemplate(tpl.title, vars),
    body: fillTemplate(tpl.body, vars),
    link,
    readAt: null,
    createdAt: nowISO(),
  });
  if (db.notifications.length > 3000) db.notifications.length = 3000;
}

/** يُرسل إشعار ترقية إن ارتفع مستوى العضو بعد إضافة نقاط */
export function notifyLevelUp(db: PortalDB, memberId: string, before: number) {
  const after = sumLedger(db.ledger, memberId).points;
  const a = levelFor(before, db.settings.rankLevels);
  const b = levelFor(after, db.settings.rankLevels);
  if (a.id !== b.id && b.minPoints > a.minPoints)
    notify(db, memberId, "rank_up", { level: b.name }, "/portal/leaderboard");
}

export const clone = <T>(x: T): T => structuredClone(x);
