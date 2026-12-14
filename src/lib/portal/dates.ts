/* =========================================================================
   التواريخ — بتوقيت الرياض، بالتقويم الميلادي وأرقام لاتينية (كما في موقع قامات)
   الأيام تُمرَّر كنصوص YYYY-MM-DD، والأوقات كنصوص ISO.
   ========================================================================= */

const LOCALE = "ar-SA-u-ca-gregory-nu-latn";
const TZ = "Asia/Riyadh";

const pad = (n: number) => String(n).padStart(2, "0");

/** اليوم بتوقيت الرياض كنص YYYY-MM-DD */
export function toISODate(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  return parts;
}

export const todayISO = () => toISODate(new Date());
export const nowISO = () => new Date().toISOString();

const parseDay = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12));
};

export function addDays(iso: string, days: number): string {
  const d = parseDay(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((parseDay(toISO).getTime() - parseDay(fromISO).getTime()) / 86_400_000);
}

/** YYYY-MM */
export const monthKey = (iso: string) => iso.slice(0, 7);
export const currentMonth = () => monthKey(todayISO());

export function addMonths(key: string, n: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1 + n, 1, 12));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

/** آخر n شهور بما فيها الشهر الحالي — من الأقدم للأحدث */
export function lastMonths(n: number, from = currentMonth()): string[] {
  return Array.from({ length: n }, (_, i) => addMonths(from, i - (n - 1)));
}

export const monthStart = (key: string) => `${key}-01`;
export function monthEnd(key: string): string {
  return addDays(monthStart(addMonths(key, 1)), -1);
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone: TZ, ...opts });

const F_MONTH = fmt({ month: "long", year: "numeric" });
const F_MONTH_SHORT = fmt({ month: "short" });
const F_MONTH_NAME = fmt({ month: "long" });
const F_DAY = fmt({ day: "numeric", month: "long" });
const F_FULL = fmt({ day: "numeric", month: "long", year: "numeric" });
const F_WEEKDAY = fmt({ weekday: "long", day: "numeric", month: "long" });
const F_TIME = fmt({ hour: "numeric", minute: "2-digit" });

export const monthLabel = (key: string) => F_MONTH.format(parseDay(monthStart(key)));
export const monthShort = (key: string) => F_MONTH_SHORT.format(parseDay(monthStart(key)));
export const monthName = (key: string) => F_MONTH_NAME.format(parseDay(monthStart(key)));

/** «15 ديسمبر» */
export const shortDate = (iso: string) => F_DAY.format(parseDay(iso));
/** «15 ديسمبر 2026» */
export const fullDate = (iso: string) => F_FULL.format(parseDay(iso));
/** «الثلاثاء، 15 ديسمبر» */
export const weekdayDate = (iso: string) => F_WEEKDAY.format(parseDay(iso));

/** «15 ديسمبر 2026 · 9:30 م» */
export function dateTime(ts: string): string {
  const d = new Date(ts);
  return `${F_FULL.format(d)} · ${F_TIME.format(d)}`;
}

/** «الآن» · «قبل 5 دقائق» · «قبل 3 ساعات» · «أمس» · «قبل 4 أيام» */
export function relativeTime(ts: string, now = Date.now()): string {
  const mins = Math.round((now - new Date(ts).getTime()) / 60_000);
  if (mins < 1) return "الآن";
  if (mins < 60) return mins <= 10 ? `قبل ${mins} دقائق` : `قبل ${mins} دقيقة`;
  const h = Math.round(mins / 60);
  if (h < 24) return h <= 10 ? `قبل ${h} ساعات` : `قبل ${h} ساعة`;
  const days = Math.round(h / 24);
  if (days === 1) return "أمس";
  if (days < 30) return days <= 10 ? `قبل ${days} أيام` : `قبل ${days} يومًا`;
  return shortDate(toISODate(new Date(ts)));
}

/** «اليوم» · «غدًا» · «بعد 3 أيام» · «متأخرة يومين» */
export function dueLabel(deadline: string, today = todayISO()): string {
  const d = daysBetween(today, deadline);
  if (d === 0) return "اليوم";
  if (d === 1) return "غدًا";
  if (d === 2) return "بعد يومين";
  if (d > 2) return d <= 10 ? `بعد ${d} أيام` : `بعد ${d} يومًا`;
  if (d === -1) return "متأخرة يومًا";
  if (d === -2) return "متأخرة يومين";
  return -d <= 10 ? `متأخرة ${-d} أيام` : `متأخرة ${-d} يومًا`;
}

/** «صباح الخير» / «مساء الخير» حسب وقت الرياض */
export function greeting(now = new Date()): string {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }).format(now),
  );
  return h >= 4 && h < 12 ? "صباح الخير" : "مساء الخير";
}
