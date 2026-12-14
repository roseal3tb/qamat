/* =========================================================================
   قاعدة البيانات التجريبية — مخزن مركزي واحد داخل المتصفح
   -------------------------------------------------------------------------
   • كل البيانات في كائن واحد يُحفظ في localStorage (عدا كلمات المرور: بصمة فقط).
   • أي تعديل يمر عبر mutate() فيُحفظ ويُبلَّغ المشتركون (فتتحدث كل الصفحات).
   • يتزامن بين التبويبات عبر حدث storage.
   هذا الملف لا يُستورد من الواجهة مباشرة — الواجهة تتعامل مع الخدمات فقط.
   ========================================================================= */
import { STORAGE_KEYS } from "../config";
import { PortalError } from "../errors";
import type {
  Announcement,
  AuditEntry,
  Committee,
  ContributionEntry,
  Department,
  Lab,
  LabInterest,
  Member,
  PortalNotification,
  PortalSettings,
  RecognitionEntry,
  RecognitionPeriod,
  Task,
  TaskComment,
} from "../types";
import { DB_VERSION, createSeed } from "./seed";

export interface PortalDB {
  version: number;
  seededAt: string;
  seededFor: string;
  members: Member[];
  departments: Department[];
  committees: Committee[];
  tasks: Task[];
  comments: TaskComment[];
  ledger: ContributionEntry[];
  notifications: PortalNotification[];
  announcements: Announcement[];
  recognitionPeriods: RecognitionPeriod[];
  recognitionEntries: RecognitionEntry[];
  labs: Lab[];
  labInterests: LabInterest[];
  audit: AuditEntry[];
  settings: PortalSettings;
  /** بصمات كلمات المرور لمن غيّرها (memberId → ملح + بصمة) */
  credentials: Record<string, { salt: string; hash: string }>;
  resetTokens: { token: string; memberId: string; expiresAt: string; usedAt: string | null }[];
  /** مهام أُرسل لأصحابها تذكير الموعد القريب */
  deadlineNotified: string[];
}

const COLLECTIONS: (keyof PortalDB)[] = [
  "members",
  "departments",
  "committees",
  "tasks",
  "comments",
  "ledger",
  "notifications",
  "announcements",
  "recognitionPeriods",
  "recognitionEntries",
  "labs",
  "labInterests",
  "audit",
];

let state: PortalDB | null = null;
const listeners = new Set<() => void>();

const storage = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

function isValid(x: unknown): x is PortalDB {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    o["version"] === DB_VERSION && COLLECTIONS.every((k) => Array.isArray(o[k])) && !!o["settings"]
  );
}

function load(): PortalDB {
  const ls = storage();
  if (ls) {
    try {
      const raw = ls.getItem(STORAGE_KEYS.db);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValid(parsed)) return parsed;
      }
    } catch {
      // بيانات تالفة — نعيد التهيئة
    }
  }
  const fresh = createSeed();
  persist(fresh);
  return fresh;
}

function persist(db: PortalDB) {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(STORAGE_KEYS.db, JSON.stringify(db));
  } catch (e) {
    if (e instanceof DOMException && /quota/i.test(e.name + e.message))
      throw new PortalError("storage_full");
  }
}

export function getDB(): PortalDB {
  if (!state) state = load();
  return state;
}

function emit() {
  listeners.forEach((l) => l());
}

/** ينفّذ تعديلًا على البيانات ثم يحفظ ويُبلغ الواجهة. يُعاد ما تعيده الدالة. */
export function mutate<T>(fn: (db: PortalDB) => T): T {
  const db = getDB();
  const snapshot = JSON.stringify(db);
  const result = fn(db);
  try {
    persist(db);
  } catch (e) {
    state = JSON.parse(snapshot) as PortalDB;
    throw e;
  }
  emit();
  return result;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** إعادة البيانات التجريبية لحالتها الأولى */
export function resetDB(): PortalDB {
  state = createSeed();
  persist(state);
  emit();
  return state;
}

/** استبدال البيانات بنسخة احتياطية (بعد التحقق من بنيتها) */
export function replaceDB(next: unknown) {
  if (!isValid(next)) throw new PortalError("invalid_backup");
  state = next;
  persist(state);
  emit();
}

/** للاختبارات: قاعدة بيانات في الذاكرة فقط */
export function setMemoryDB(db: PortalDB) {
  state = db;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEYS.db || !e.newValue) return;
    try {
      const parsed: unknown = JSON.parse(e.newValue);
      if (isValid(parsed)) {
        state = parsed;
        emit();
      }
    } catch {
      // تجاهل
    }
  });
}

/* ----------------------------- مساعدات ----------------------------- */

let seq = 0;
export function newId(prefix: string): string {
  seq = (seq + 1) % 1_000_000;
  return `${prefix}${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export const nowISO = () => new Date().toISOString();

export function audit(db: PortalDB, entry: Omit<AuditEntry, "id" | "at">) {
  db.audit.unshift({ id: newId("x"), at: nowISO(), ...entry });
  if (db.audit.length > 800) db.audit.length = 800;
}
