/* =========================================================================
   البيانات التجريبية — تُبنى من محتوى قامات الموثّق في المستودع
   -------------------------------------------------------------------------
   موثّق (من src/data/qamatData.ts):
     • قيادة المبادرة، الإدارات الخمس، اللجان ووصف مهامها، وأسماء الأعضاء
     • متميزو شهر نوفمبر 2026 (منشورون في صفحة /featured)
     • مجالات قامات الستة (تُستخدم أساسًا للمختبرات القادمة)
   تجريبي (مولَّد بمولّد أرقام ثابت حتى تتكرر النتيجة):
     • المهام وحالاتها، الساعات والنقاط، التعليقات، الإشعارات، الإعلانات،
       البريد الإلكتروني للحسابات، تواريخ الانضمام، وسجل تكريم أكتوبر.
   كل سجل تجريبي يحمل source: "demo"، والواجهة تُظهر ذلك بوضوح.
   ========================================================================= */
import {
  departments as rosterDepartments,
  featuredDepartments,
  featuredMonth,
  featuredPeople,
  fields,
  founders,
  joinDepartments,
  joinTechnicalCommittee,
} from "@/data/qamatData";
import {
  DEFAULT_NOTIFICATION_TEMPLATES,
  DEFAULT_POINTS,
  DEFAULT_RANK_LEVELS,
  DEFAULT_ROLE_PERMISSIONS,
} from "../constants";
import { addDays, addMonths, monthEnd, monthKey, todayISO } from "../dates";
import { awardedPoints, buildLeaderboard, defaultTaskPoints, buildDepartmentBoard } from "../rules";
import type {
  Announcement,
  AuditEntry,
  Committee,
  ContributionEntry,
  DemoAccount,
  Department,
  DepartmentIcon,
  Gender,
  Lab,
  Member,
  NotificationPrefs,
  NotificationType,
  PortalNotification,
  PortalSettings,
  Priority,
  RecognitionEntry,
  RecognitionKind,
  RecognitionPeriod,
  Role,
  Task,
  TaskComment,
  TaskEvent,
  TaskStatus,
} from "../types";
import type { PortalDB } from "./db";

export const DB_VERSION = 1;

/** كلمة مرور العرض التجريبي — مشتركة لكل الحسابات التجريبية ولا تُخزَّن */
export const DEMO_PASSWORD = "Qamat2026";

/* ----------------------------- مولّد أرقام ثابت ----------------------------- */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ----------------------------- مطابقة الأسماء ----------------------------- */

export const normalizeName = (s: string) =>
  s.trim().replace(/\s+/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

/* ----------------------------- الهيكل ----------------------------- */

const DEPT_META: Record<string, { id: string; icon: DepartmentIcon; tint: string }> = {
  "إدارة التقنية": { id: "tech", icon: "cpu", tint: "#1b264a" },
  "إدارة الموارد البشرية": { id: "hr", icon: "users", tint: "#19474c" },
  "إدارة الإعلام والمحتوى": { id: "media", icon: "megaphone", tint: "#a88d68" },
  "إدارة العلاقات العامة": { id: "pr", icon: "share", tint: "#5e8c80" },
  "إدارة التشغيل والتطوير": { id: "ops", icon: "settings", tint: "#4a5f8c" },
};

const COMMITTEE_ID: Record<string, string> = {
  "اللجنة التقنية": "tech-core",
  "لجنة الاستقطاب": "hr-recruit",
  "لجنة متابعة الأداء": "hr-performance",
  "لجنة كتابة المحتوى والتسويق": "media-content",
  "لجنة التصاميم": "media-design",
  "لجنة التصوير والمونتاج": "media-video",
  "لجنة الشراكات": "pr-partnerships",
  "لجنة التعاونات": "pr-collab",
  "لجنة الابتكار والتطوير": "ops-innovation",
  "لجنة التنظيم": "ops-organizing",
};

/** وصف اللجان كما في صفحة الانضمام */
function committeeDescription(name: string): string {
  if (name === joinTechnicalCommittee.name) return joinTechnicalCommittee.description;
  for (const d of joinDepartments)
    for (const c of d.committees) if (c.name === name) return c.description;
  return "";
}

/* ----------------------------- الحسابات التجريبية ----------------------------- */

const DEMO_ALIASES: { email: string; name: string; role: Role; label: string; hint: string }[] = [
  {
    email: "super@qamat.test",
    name: "هيا آل شافي",
    role: "super_admin",
    label: "قائد المبادرة",
    hint: "كل الصلاحيات، بما فيها الإعدادات العامة",
  },
  {
    email: "admin@qamat.test",
    name: "موسى العتيبي",
    role: "admin",
    label: "مشرف المبادرة",
    hint: "إدارة الأعضاء والإدارات والمهام والتقارير",
  },
  {
    email: "leader@qamat.test",
    name: "بندر الحرامله",
    role: "dept_leader",
    label: "قائد إدارة",
    hint: "قائد إدارة التشغيل والتطوير",
  },
  {
    email: "deputy@qamat.test",
    name: "تولين الصلوي",
    role: "dept_deputy",
    label: "نائب إدارة",
    hint: "نائبة إدارة التشغيل والتطوير",
  },
  {
    email: "committee@qamat.test",
    name: "تركي السهلي",
    role: "committee_leader",
    label: "قائد لجنة",
    hint: "قائد لجنة الابتكار والتطوير",
  },
  {
    email: "member@qamat.test",
    name: "دانه الهلال",
    role: "member",
    label: "عضو",
    hint: "عضوة في لجنة الابتكار والتطوير",
  },
];

export const DEMO_ACCOUNTS: DemoAccount[] = DEMO_ALIASES.map(({ email, role, label, hint }) => ({
  email,
  password: DEMO_PASSWORD,
  role,
  label,
  hint,
}));

/* ----------------------------- القيم الافتراضية للتفضيلات ----------------------------- */

const ALL_TYPES: NotificationType[] = [
  "task_assigned",
  "task_submitted",
  "deadline",
  "task_approved",
  "task_rejected",
  "changes_requested",
  "comment",
  "announcement",
  "recognition",
  "rank_up",
  "admin",
];

export function defaultNotificationPrefs(): NotificationPrefs {
  return {
    inApp: Object.fromEntries(ALL_TYPES.map((t) => [t, true])) as Record<NotificationType, boolean>,
    email: false,
    push: false,
    toasts: true,
  };
}

export function blankMember(
  partial: Partial<Member> & Pick<Member, "id" | "fullName" | "email">,
): Member {
  const now = new Date().toISOString();
  return {
    gender: null,
    avatar: null,
    role: "member",
    position: "عضو",
    departmentId: null,
    committeeId: null,
    status: "active",
    joinedAt: todayISO(),
    bio: "",
    skills: [],
    interests: [],
    links: {},
    privacy: { visibility: "members", showEmail: false, showStats: true },
    notificationPrefs: defaultNotificationPrefs(),
    appearance: { density: "comfortable", reduceMotion: false, sidebarCollapsed: false },
    source: "created",
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

export function defaultSettings(): PortalSettings {
  return {
    rankLevels: DEFAULT_RANK_LEVELS.map((l) => ({ ...l })),
    points: structuredClone(DEFAULT_POINTS),
    rolePermissions: structuredClone(DEFAULT_ROLE_PERMISSIONS),
    messageTemplates: [
      {
        id: "tpl-welcome",
        name: "ترحيب بعضو جديد",
        channel: "email",
        subject: "أهلًا بك في قامات، {name}",
        body: "يسعدنا انضمامك إلى {department}. حسابك في بوابة الأعضاء جاهز، ويمكنك الدخول عبر {link}.",
      },
      {
        id: "tpl-reminder",
        name: "تذكير بموعد تسليم",
        channel: "email",
        subject: "تذكير: {task}",
        body: "مرحبًا {name}، نذكّرك بأن موعد تسليم «{task}» هو {due}. نتمنى لك التوفيق.",
      },
      {
        id: "tpl-recognition",
        name: "تهنئة متميزي الشهر",
        channel: "in_app",
        subject: "مبارك يا {name}",
        body: "تقديرًا لعطائك خلال {period}، نحتفي باسمك ضمن متميزي قامات.",
      },
    ],
    notificationTemplates: structuredClone(DEFAULT_NOTIFICATION_TEMPLATES),
    updatedAt: new Date().toISOString(),
  };
}

/* ----------------------------- قوالب المهام التجريبية ----------------------------- */

type TaskTemplate = [title: string, description: string, hours: number, priority: Priority];

const TEMPLATES: Record<string, TaskTemplate[]> = {
  "tech-core": [
    [
      "تحديث صفحة البرامج في الموقع",
      "إضافة البرنامج الجديد وتحديث مواعيد التسجيل وشعارات الشركاء في صفحة البرامج.",
      4,
      "high",
    ],
    [
      "مراجعة الموقع على مقاسات الجوال",
      "اختبار صفحات الموقع على مقاسات الجوال المختلفة وتوثيق الملاحظات مع لقطات الشاشة.",
      3,
      "medium",
    ],
    [
      "معالجة ملاحظات نموذج الانضمام",
      "حل الملاحظات المرفوعة على نموذج الانضمام والتحقق من وصول الطلبات للجدول.",
      3,
      "high",
    ],
    [
      "تحسين سرعة صفحة الإنجازات",
      "ضغط الوسائط وتأجيل تحميل الفيديوهات لتحسين سرعة الصفحة.",
      5,
      "medium",
    ],
    [
      "دعم تقني لفعالية البرنامج التقني",
      "تجهيز الأجهزة والعرض والاتصال يوم الفعالية والتواجد للدعم.",
      6,
      "urgent",
    ],
    [
      "توثيق خطوات نشر الموقع",
      "كتابة دليل مختصر لخطوات النشر والتحديث لبقية أعضاء اللجنة.",
      2,
      "low",
    ],
  ],
  "hr-recruit": [
    [
      "فرز طلبات الانضمام الجديدة",
      "مراجعة الطلبات الواردة وتصنيفها حسب اللجان المطلوبة.",
      4,
      "high",
    ],
    [
      "جدولة مقابلات المتقدمين",
      "التنسيق مع قادة اللجان وتحديد مواعيد المقابلات وإبلاغ المتقدمين.",
      3,
      "high",
    ],
    [
      "إرسال إشعارات القبول والاعتذار",
      "إرسال الرسائل الرسمية عبر البريد الإلكتروني وفق القوالب المعتمدة.",
      2,
      "medium",
    ],
    [
      "تحديث ملف الهيكلة بالأعضاء الجدد",
      "إضافة المقبولين إلى ملف الهيكلة وتجهيز حساباتهم.",
      2,
      "medium",
    ],
    [
      "تحديث قاعدة بيانات المتقدمين",
      "توثيق بيانات غير المقبولين للاستفادة منهم في الفرص القادمة.",
      2,
      "low",
    ],
  ],
  "hr-performance": [
    [
      "متابعة التزام الأعضاء بالمهام",
      "رصد تقدم مهام اللجان خلال الأسبوع وتوثيق الملاحظات.",
      3,
      "high",
    ],
    ["إعداد تقرير الأداء الشهري", "تجميع مؤشرات الأداء لكل لجنة وإعداد ملخص للقيادة.", 5, "high"],
    [
      "لقاءات متابعة مع قادة اللجان",
      "التنسيق مع اللجان لمعرفة التحديات التي تؤثر في أداء الأعضاء.",
      3,
      "medium",
    ],
    ["توثيق ملاحظات التحسين", "توثيق ما يحتاج إلى تحسين ومتابعة معالجته مع اللجان.", 2, "medium"],
    [
      "استبيان تجربة الأعضاء",
      "إعداد استبيان قصير عن تجربة الأعضاء داخل المبادرة وتحليل نتائجه.",
      4,
      "low",
    ],
  ],
  "media-content": [
    [
      "كتابة محتوى حملة البرنامج التقني",
      "صياغة نصوص المنشورات والكابشن والرسائل الإعلامية للحملة.",
      4,
      "high",
    ],
    [
      "جدولة منشورات الأسبوع",
      "إعداد جدول النشر في حسابات المبادرة ومراجعته مع لجنة التصاميم.",
      2,
      "medium",
    ],
    ["كتابة إعلان متميزي الشهر", "كتابة نص إعلان متميزي الشهر بصيغة تليق بالمكرمين.", 2, "medium"],
    [
      "خطة الترويج للفعالية القادمة",
      "اقتراح أفكار الحملة واختيار الأسلوب الأنسب للوصول للجمهور.",
      4,
      "high",
    ],
    [
      "صياغة رسالة الإعلان عن شراكة",
      "كتابة الرسالة الإعلامية الخاصة بالإعلان عن شراكة جديدة.",
      2,
      "medium",
    ],
  ],
  "media-design": [
    [
      "تصميم إعلان البرنامج التقني",
      "تصميم الإعلان الرئيسي ونسخ المقاسات للمنصات المختلفة.",
      5,
      "urgent",
    ],
    ["قالب موحد لمنشورات المنصات", "إعداد قالب تصميمي موحد يلتزم بهوية قامات.", 4, "medium"],
    ["تصاميم متميزي الشهر", "تصميم بطاقات متميزي الشهر للنشر في الحسابات.", 3, "high"],
    [
      "تصميم عرض تقديمي تعريفي",
      "عرض تقديمي يعرّف بالمبادرة لاستخدامه مع الجهات الشريكة.",
      5,
      "medium",
    ],
    ["تصميم شهادات المشاركين", "تصميم شهادات إتمام البرنامج بهوية قامات.", 3, "medium"],
  ],
  "media-video": [
    ["مونتاج فيديو ملخص الفعالية", "مونتاج فيديو قصير يلخص أبرز لحظات الفعالية.", 6, "high"],
    ["تغطية تصويرية لفعالية حضورية", "تصوير الفعالية وتسليم الصور المختارة خلال يومين.", 5, "high"],
    [
      "تصوير محتوى الحملة التسويقية",
      "تصوير اللقطات المطلوبة للحملة وفق خطة لجنة المحتوى.",
      4,
      "medium",
    ],
    ["إعداد فيديو تشويقي قصير", "إعداد إعلان تشويقي مدته أقل من 30 ثانية.", 3, "medium"],
  ],
  "pr-partnerships": [
    [
      "حصر الجهات المرشحة للشراكة",
      "إعداد قائمة بالجهات والجمعيات والشركات المناسبة لدعم المبادرة.",
      4,
      "high",
    ],
    [
      "ملف التعريف بالمبادرة للرعاة",
      "تحديث ملف التعريف بالمبادرة وفرص الرعاية المتاحة.",
      3,
      "medium",
    ],
    ["التواصل مع جهة مرشحة للاستضافة", "التواصل مع جهة يمكنها استضافة أنشطة المبادرة.", 3, "high"],
    [
      "متابعة مسودة اتفاقية شراكة",
      "متابعة الملاحظات على مسودة الاتفاقية مع الجهة الشريكة.",
      2,
      "medium",
    ],
  ],
  "pr-collab": [
    ["حجز قاعة الجلسة القادمة", "حجز القاعة المناسبة والتنسيق مع الجهة المسؤولة عنها.", 2, "high"],
    ["التنسيق مع متحدث الجلسة", "التواصل مع المتحدث وتأكيد الموعد وتفاصيل مشاركته.", 3, "high"],
    ["طلب رعاية لفعالية", "التواصل مع الشركات للحصول على رعاية خاصة بالفعالية.", 3, "medium"],
    [
      "جدول مواعيد المتحدثين",
      "ترتيب مواعيد المتحدثين ومشاركة الجدول مع لجنة التنظيم.",
      2,
      "medium",
    ],
  ],
  "ops-innovation": [
    [
      "مقترح برنامج نوعي جديد",
      "تطوير فكرة برنامج يتوافق مع أهداف المبادرة مع تصور مبدئي للتنفيذ.",
      5,
      "high",
    ],
    ["دراسة تحسين رحلة المشارك", "تحليل مراحل رحلة المشارك واقتراح تحسينات عملية.", 4, "medium"],
    [
      "ورشة عصف ذهني للفعاليات",
      "تنظيم ورشة داخلية لابتكار فعاليات تعزز تفاعل الأعضاء.",
      3,
      "medium",
    ],
    [
      "تحليل ملاحظات المشاركين",
      "تحليل ملاحظات المشاركين في البرامج السابقة وتلخيص الفرص.",
      3,
      "high",
    ],
    ["رصد ممارسات المبادرات المماثلة", "رصد أفضل الممارسات وتوظيفها بما يخدم المبادرة.", 2, "low"],
    ["مقترح فعالية تفاعلية للأعضاء", "تصميم فعالية داخلية قصيرة لتعزيز روح الفريق.", 3, "medium"],
  ],
  "ops-organizing": [
    [
      "إعداد الجدول التنظيمي للبرنامج",
      "ترتيب مراحل البرنامج ومواعيده وفق الخطة المعتمدة.",
      4,
      "urgent",
    ],
    [
      "توزيع الأدوار التنظيمية",
      "توزيع أدوار يوم الفعالية على أعضاء الفريق ومتابعة التنفيذ.",
      3,
      "high",
    ],
    ["تنظيم استقبال المشاركين", "تنظيم حركة المشاركين والحضور ووضوح الإجراءات.", 4, "high"],
    [
      "متابعة الالتزام بجدول الفقرات",
      "متابعة سير الفقرات والالتزام بالجدول يوم الفعالية.",
      3,
      "medium",
    ],
    ["قائمة تجهيزات الفعالية", "حصر المستلزمات والتأكد من جاهزيتها قبل الفعالية.", 2, "medium"],
  ],
};

const LEADER_TEMPLATES: TaskTemplate[] = [
  [
    "خطة الإدارة للشهر القادم",
    "خطة مختصرة بأهداف الإدارة ومهام لجانها ومؤشرات المتابعة.",
    4,
    "high",
  ],
  ["تقرير إنجاز الإدارة", "ملخص بما أنجزته الإدارة خلال الشهر والتحديات وخطة المعالجة.", 3, "high"],
  ["اجتماع متابعة مع قادة اللجان", "اجتماع لمراجعة سير المهام وتوزيع الأولويات.", 2, "medium"],
  [
    "مراجعة جودة مخرجات اللجان",
    "مراجعة عينة من مخرجات اللجان وتقديم ملاحظات التحسين.",
    3,
    "medium",
  ],
];

const COMMENTS = [
  "بدأت العمل عليها، وأشارك التحديث قبل نهاية الأسبوع.",
  "ممتاز، انتبه لتوحيد الخطوط مع هوية قامات.",
  "أرفقت مسودة أولية للمراجعة.",
  "شكرًا على المتابعة، عدّلت الملاحظات.",
  "هل نحتاج نسخة إضافية بمقاس مختلف؟",
  "نعم، أضف نسخة مربعة للمنصات.",
  "العمل مرتب، يعطيك العافية.",
];

/* ----------------------------- البناء ----------------------------- */

type Ctx = {
  rand: () => number;
  pick: <T>(arr: T[]) => T;
  int: (a: number, b: number) => number;
  today: string;
  id: (prefix: string) => string;
};

function makeCtx(today: string): Ctx {
  const rand = mulberry32(20261215);
  let n = 0;
  return {
    rand,
    pick: <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)]!,
    int: (a: number, b: number) => a + Math.floor(rand() * (b - a + 1)),
    today,
    id: (prefix: string) => `${prefix}${(++n).toString(36).padStart(4, "0")}`,
  };
}

const at = (day: string, hour = 10, minute = 0) =>
  `${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+03:00`;
/** وقت ISO لا يتجاوز «الآن» (البيانات المولّدة لليوم الحالي قد تقع ساعاتها في المستقبل) */
const iso = (local: string) =>
  new Date(Math.min(new Date(local).getTime(), Date.now() - 20 * 60_000)).toISOString();

function genderFromTitle(title: string): Gender | null {
  const t = title.trim();
  if (/^(قائدة|نائبة)/.test(t)) return "f";
  if (/^(قائد|نائب)/.test(t)) return "m";
  return null;
}

function buildStructure(ctx: Ctx) {
  const now = new Date().toISOString();
  const featuredByName = new Map(featuredPeople.map((p) => [normalizeName(p.name), p]));
  const members: Member[] = [];
  const departments: Department[] = [];
  const committees: Committee[] = [];
  let counter = 0;

  const addMember = (
    name: string,
    role: Role,
    position: string,
    departmentId: string | null,
    committeeId: string | null,
    gender: Gender | null,
  ) => {
    counter++;
    const alias = DEMO_ALIASES.find((a) => normalizeName(a.name) === normalizeName(name));
    const featured = featuredByName.get(normalizeName(name));
    const joinedAt =
      role === "member"
        ? addDays("2026-09-01", ctx.int(0, 45))
        : addDays("2026-08-10", ctx.int(0, 20));
    const m = blankMember({
      id: `m${String(counter).padStart(3, "0")}`,
      fullName: name.trim(),
      email: alias?.email ?? `member${String(counter).padStart(3, "0")}@qamat.test`,
      gender: gender ?? featured?.gender ?? null,
      role,
      position,
      departmentId,
      committeeId,
      joinedAt,
      source: "roster",
      createdAt: now,
      updatedAt: now,
    });
    members.push(m);
    return m;
  };

  const [lead, vice] = founders;
  if (lead) addMember(lead.name, "super_admin", lead.role, null, null, "f");
  if (vice) addMember(vice.name, "admin", vice.role, null, null, "m");

  for (const d of rosterDepartments) {
    const meta = DEPT_META[d.name] ?? {
      id: `d${departments.length + 1}`,
      icon: "spark",
      tint: "#19474c",
    };
    const groups = d.members ?? [];
    const dept: Department = {
      id: meta.id,
      name: d.name,
      description: groups.length
        ? `تعمل ${d.name} من خلال: ${groups.map((g) => g.committee).join("، ")}.`
        : "",
      tint: meta.tint,
      icon: meta.icon,
      leaderId: null,
      deputyId: null,
      archived: false,
      source: "roster",
      createdAt: now,
    };
    departments.push(dept);
    for (const g of groups) {
      committees.push({
        id: COMMITTEE_ID[g.committee] ?? `${meta.id}-c${committees.length + 1}`,
        departmentId: dept.id,
        name: g.committee,
        description: committeeDescription(g.committee),
        leaderId: null,
        deputyId: null,
        archived: false,
        source: "roster",
      });
    }
    const deptCommittees = committees.filter((c) => c.departmentId === dept.id);

    const [leader, deputy] = d.leadership;
    if (leader) {
      const g = genderFromTitle(leader.role);
      const m = addMember(
        leader.name,
        "dept_leader",
        `${g === "f" ? "قائدة" : "قائد"} ${d.name}`,
        dept.id,
        null,
        g,
      );
      dept.leaderId = m.id;
    }
    if (deputy) {
      const g = genderFromTitle(deputy.role);
      const m = addMember(
        deputy.name,
        "dept_deputy",
        `${g === "f" ? "نائبة" : "نائب"} ${d.name}`,
        dept.id,
        null,
        g,
      );
      dept.deputyId = m.id;
    }
    for (const cl of d.committees) {
      const committee = deptCommittees.find((c) => {
        const key = c.name.replace(/^(لجنة|اللجنة)\s+/, "").split(" ")[0] ?? "";
        return key && cl.role.includes(key);
      });
      const m = addMember(
        cl.name,
        "committee_leader",
        cl.role,
        dept.id,
        committee?.id ?? null,
        genderFromTitle(cl.role),
      );
      if (committee) {
        if (/^نائب/.test(cl.role.trim())) committee.deputyId = m.id;
        else committee.leaderId = m.id;
      }
    }
    for (const g of groups) {
      const cid = COMMITTEE_ID[g.committee] ?? null;
      for (const p of g.members) {
        const featured = featuredByName.get(normalizeName(p.name));
        const gender = featured?.gender ?? null;
        addMember(
          p.name,
          "member",
          gender === "m" ? "عضو" : gender === "f" ? "عضوة" : "عضو",
          dept.id,
          cid,
          gender,
        );
      }
    }
  }

  // حالات عضوية متنوعة (تجريبية) — بعيدًا عن الحسابات التجريبية
  const plain = members.filter(
    (m) => m.role === "member" && !DEMO_ALIASES.some((a) => a.email === m.email),
  );
  for (const i of [7, 23, 41]) if (plain[i]) plain[i]!.status = "on_leave";
  for (const i of [15, 58]) if (plain[i]) plain[i]!.status = "inactive";

  return { members, departments, committees };
}

function reviewerFor(
  member: Member,
  s: { members: Member[]; departments: Department[]; committees: Committee[] },
): string {
  const admin = s.members.find((m) => m.role === "admin")!;
  if (member.role === "dept_leader" || member.role === "dept_deputy" || !member.departmentId)
    return admin.id;
  const dept = s.departments.find((d) => d.id === member.departmentId);
  if (member.role === "committee_leader") return dept?.leaderId ?? dept?.deputyId ?? admin.id;
  const c = s.committees.find((x) => x.id === member.committeeId);
  return c?.leaderId ?? dept?.leaderId ?? dept?.deputyId ?? admin.id;
}

type Plan = { status: TaskStatus | "overdue"; ageDays: number };

function planFor(ctx: Ctx, activity: number): Plan[] {
  const plans: Plan[] = [];
  const pastCount = Math.round(1 + activity * 5);
  for (let i = 0; i < pastCount; i++) {
    const age = ctx.int(22, 125);
    const r = ctx.rand();
    plans.push({
      status:
        r < 0.84 ? "completed" : r < 0.9 ? "rejected" : r < 0.96 ? "overdue" : "changes_requested",
      ageDays: age,
    });
  }
  const recent = ctx.int(1, 3);
  for (let i = 0; i < recent; i++) {
    const r = ctx.rand();
    plans.push({
      status:
        r < 0.22
          ? "new"
          : r < 0.5
            ? "in_progress"
            : r < 0.68
              ? "in_review"
              : r < 0.78
                ? "changes_requested"
                : r < 0.9
                  ? "completed"
                  : "overdue",
      ageDays: ctx.int(2, 18),
    });
  }
  return plans;
}

const DEMO_MEMBER_PLAN: Plan[] = [
  { status: "new", ageDays: 1 },
  { status: "new", ageDays: 3 },
  { status: "in_progress", ageDays: 6 },
  { status: "in_review", ageDays: 9 },
  { status: "changes_requested", ageDays: 11 },
  { status: "overdue", ageDays: 16 },
  { status: "completed", ageDays: 8 },
  { status: "completed", ageDays: 30 },
  { status: "completed", ageDays: 44 },
  { status: "completed", ageDays: 62 },
  { status: "completed", ageDays: 90 },
];

function buildTasks(
  ctx: Ctx,
  s: { members: Member[]; departments: Department[]; committees: Committee[] },
  settings: PortalSettings,
) {
  const tasks: Task[] = [];
  const ledger: ContributionEntry[] = [];
  const comments: TaskComment[] = [];
  const { today } = ctx;

  const ev = (
    day: string,
    hour: number,
    actorId: string | null,
    type: TaskEvent["type"],
    text: string,
  ): TaskEvent => ({
    id: ctx.id("e"),
    at: iso(at(day, hour, ctx.int(0, 59))),
    actorId,
    type,
    text,
  });

  const workers = s.members.filter(
    (m) => m.role !== "super_admin" && m.role !== "admin" && m.status !== "inactive",
  );
  for (const member of workers) {
    const isDemo = member.email === "member@qamat.test";
    const activity = isDemo ? 0.9 : member.status === "on_leave" ? 0.15 : 0.25 + ctx.rand() * 0.75;
    const plans = isDemo ? DEMO_MEMBER_PLAN : planFor(ctx, activity);
    const pool =
      member.role === "dept_leader" || member.role === "dept_deputy"
        ? LEADER_TEMPLATES
        : member.role === "committee_leader"
          ? [...LEADER_TEMPLATES.slice(2), ...(TEMPLATES[member.committeeId ?? ""] ?? [])]
          : (TEMPLATES[member.committeeId ?? ""] ?? LEADER_TEMPLATES);
    const reviewer = reviewerFor(member, s);

    plans.forEach((plan, i) => {
      const tpl = pool[(i + ctx.int(0, pool.length - 1)) % pool.length]!;
      const [title, description, hours, priority] = tpl;
      const created = addDays(today, -plan.ageDays);
      let deadline = addDays(created, ctx.int(6, 16));
      if (plan.status === "overdue") deadline = addDays(today, -ctx.int(1, 6));
      if (
        plan.status === "new" ||
        plan.status === "in_progress" ||
        plan.status === "changes_requested"
      )
        if (deadline < today) deadline = addDays(today, ctx.int(2, 10));
      const est = hours;
      const task: Task = {
        id: ctx.id("t"),
        title,
        description,
        departmentId: member.departmentId ?? "ops",
        committeeId: member.committeeId,
        assigneeId: member.id,
        seats: null,
        parentId: null,
        createdBy: reviewer,
        createdAt: iso(at(created, 9)),
        updatedAt: iso(at(created, 9)),
        deadline,
        priority,
        status: "new",
        progress: 0,
        estimatedHours: est,
        approvedHours: null,
        points: defaultTaskPoints(priority, est, settings.points),
        awardedPoints: null,
        attachments: [],
        submissions: [],
        reviews: [],
        history: [
          ev(created, 9, reviewer, "created", "أنشأ المهمة"),
          ev(created, 9, reviewer, "assigned", `أسندها إلى ${member.fullName}`),
        ],
        completedAt: null,
        archived: false,
        source: "demo",
      };
      const startDay = addDays(created, ctx.int(0, 2));
      const started = () => {
        task.history.push(ev(startDay, 11, member.id, "started", "بدأ العمل على المهمة"));
        task.status = "in_progress";
      };
      const submit = (day: string, note: string) => {
        const sub = {
          id: ctx.id("s"),
          memberId: member.id,
          at: iso(at(day, ctx.int(12, 22))),
          note,
          links: ctx.rand() < 0.6 ? ["https://drive.google.com/qamat-demo"] : [],
          attachments: [],
          requestedHours: null,
        };
        task.submissions.push(sub);
        task.history.push({
          id: ctx.id("e"),
          at: sub.at,
          actorId: member.id,
          type: "submitted",
          text: "سلّم المهمة للمراجعة",
        });
        task.status = "in_review";
        task.progress = 100;
      };
      const review = (day: string, decision: "approved" | "changes_requested" | "rejected") => {
        const when = iso(at(day, ctx.int(9, 20)));
        const onTime =
          (task.submissions[task.submissions.length - 1]?.at.slice(0, 10) ?? day) <= task.deadline;
        const approvedHours =
          decision === "approved"
            ? Math.max(1, est + (ctx.rand() < 0.2 ? 1 : ctx.rand() < 0.15 ? -1 : 0))
            : null;
        const pts =
          approvedHours !== null
            ? awardedPoints(priority, approvedHours, onTime, settings.points)
            : null;
        task.reviews.push({
          id: ctx.id("r"),
          reviewerId: reviewer,
          at: when,
          decision,
          feedback:
            decision === "approved"
              ? ctx.pick([
                  "عمل متقن، شكرًا لك.",
                  "ممتاز، يعطيك العافية.",
                  "تسليم مرتب وفي وقته.",
                  "",
                ])
              : decision === "changes_requested"
                ? "نحتاج توحيد التنسيق وإضافة المصادر، ثم أعد التسليم."
                : "التسليم لا يغطي المطلوب في وصف المهمة.",
          approvedHours,
          awardedPoints: pts,
        });
        task.history.push({
          id: ctx.id("e"),
          at: when,
          actorId: reviewer,
          type: decision,
          text:
            decision === "approved"
              ? "اعتمد المهمة"
              : decision === "rejected"
                ? "رفض التسليم"
                : "طلب تعديلات",
        });
        if (decision === "approved") {
          task.status = "completed";
          task.approvedHours = approvedHours;
          task.awardedPoints = pts;
          task.completedAt = when;
          ledger.push({
            id: ctx.id("c"),
            memberId: member.id,
            taskId: task.id,
            hours: approvedHours ?? 0,
            points: pts ?? 0,
            date: day,
            approvedBy: reviewer,
            note: title,
            kind: "task",
          });
        } else if (decision === "rejected") {
          task.status = "rejected";
          task.completedAt = when;
        } else {
          task.status = "changes_requested";
          task.progress = ctx.int(70, 90);
        }
      };

      switch (plan.status) {
        case "new":
          break;
        case "in_progress":
          started();
          task.progress = ctx.int(20, 75);
          task.history.push(
            ev(
              addDays(startDay, 1),
              18,
              member.id,
              "progress",
              `حدّث التقدم إلى ${task.progress}%`,
            ),
          );
          break;
        case "overdue":
          started();
          task.progress = ctx.int(25, 60);
          break;
        case "in_review": {
          started();
          const day = addDays(today, -ctx.int(0, 2));
          submit(day < startDay ? startDay : day, "أنهيت المطلوب وأرفقت الرابط للمراجعة.");
          break;
        }
        case "changes_requested": {
          started();
          const subDay = addDays(startDay, ctx.int(1, 4));
          const d1 = subDay > today ? today : subDay;
          submit(d1, "نسخة أولى للمراجعة.");
          const rDay = addDays(d1, 1) > today ? today : addDays(d1, 1);
          review(rDay, "changes_requested");
          break;
        }
        case "completed":
        case "rejected": {
          started();
          const late = ctx.rand() < 0.15;
          let subDay = late
            ? addDays(task.deadline, ctx.int(1, 3))
            : addDays(task.deadline, -ctx.int(0, 4));
          if (subDay < startDay) subDay = startDay;
          if (subDay > today) subDay = today;
          submit(subDay, "تم الإنجاز وفق المطلوب.");
          let rDay = addDays(subDay, ctx.int(0, 2));
          if (rDay > today) rDay = today;
          if (plan.status === "completed" && rDay === today && plan.ageDays > 3) rDay = subDay;
          review(rDay, plan.status === "completed" ? "approved" : "rejected");
          break;
        }
      }
      task.updatedAt = task.history[task.history.length - 1]!.at;
      tasks.push(task);

      if (task.status !== "new" && ctx.rand() < (isDemo ? 0.7 : 0.22)) {
        const n = ctx.int(1, 3);
        for (let k = 0; k < n; k++) {
          const day = addDays(created, Math.min(plan.ageDays, k + 1));
          comments.push({
            id: ctx.id("k"),
            taskId: task.id,
            authorId: k % 2 === 0 ? member.id : reviewer,
            body: COMMENTS[(k + ctx.int(0, COMMENTS.length - 1)) % COMMENTS.length]!,
            at: iso(at(day > today ? today : day, 13 + k)),
          });
        }
      }
    });
  }

  // مهمة مفتوحة للاستلام في كل لجنة
  for (const committee of s.committees) {
    const d = s.departments.find((x) => x.id === committee.departmentId)!;
    const creator = committee.leaderId ?? d.leaderId ?? d.deputyId;
    const pool = TEMPLATES[committee.id] ?? LEADER_TEMPLATES;
    const tpl = pool[ctx.int(0, pool.length - 1)]!;
    const created = addDays(today, -ctx.int(0, 3));
    tasks.push({
      id: ctx.id("t"),
      title: tpl[0],
      description: `${tpl[1]} (مهمة مفتوحة: يستلمها من يرغب من أعضاء اللجنة حتى تكتمل المقاعد)`,
      departmentId: d.id,
      committeeId: committee.id,
      assigneeId: null,
      seats: ctx.int(2, 4),
      parentId: null,
      createdBy: creator ?? s.members[1]!.id,
      createdAt: iso(at(created, 10)),
      updatedAt: iso(at(created, 10)),
      deadline: addDays(today, ctx.int(6, 14)),
      priority: tpl[3],
      status: "new",
      progress: 0,
      estimatedHours: tpl[2],
      approvedHours: null,
      points: defaultTaskPoints(tpl[3], tpl[2], settings.points),
      awardedPoints: null,
      attachments: [],
      submissions: [],
      reviews: [],
      history: [ev(created, 10, creator ?? null, "created", "أنشأ مهمة مفتوحة للاستلام")],
      completedAt: null,
      archived: false,
      source: "demo",
    });
  }

  return { tasks, ledger, comments };
}

function buildAnnouncements(ctx: Ctx, members: Member[]): Announcement[] {
  const { today } = ctx;
  const superAdmin = members.find((m) => m.role === "super_admin")!;
  const admin = members.find((m) => m.role === "admin")!;
  const opsLeader = members.find((m) => m.email === "leader@qamat.test") ?? admin;
  const make = (
    title: string,
    body: string,
    author: Member,
    status: Announcement["status"],
    days: number,
    extra: Partial<Announcement> = {},
  ): Announcement => {
    // الإعلان المجدول يبقى في المستقبل (لا يُقيَّد بـ«الآن»)
    const when =
      status === "scheduled"
        ? new Date(at(addDays(today, days), 10)).toISOString()
        : iso(at(addDays(today, days), 10));
    return {
      id: ctx.id("a"),
      title,
      body,
      audience: { kind: "all", departmentIds: [], roles: [] },
      status,
      pinned: false,
      publishAt: status === "scheduled" ? when : null,
      publishedAt: status === "published" ? when : null,
      authorId: author.id,
      createdAt: iso(at(addDays(today, Math.min(days, 0) - 1), 9)),
      updatedAt: when,
      source: "demo",
      ...extra,
    };
  };
  return [
    make(
      "أهلًا بكم في بوابة أعضاء قامات",
      "هذه نسخة تجريبية من بوابة الأعضاء: مهامك، وساعات مساهمتك ونقاطك، ولوحة الصدارة، ومجتمع قامات في مكان واحد.\n\nالأرقام والمهام المعروضة حاليًا بيانات تجريبية لاستعراض التجربة، وستُستبدل بالبيانات الفعلية عند ربط البوابة بالخادم.",
      superAdmin,
      "published",
      -9,
      { pinned: true },
    ),
    make(
      "تذكير: مواعيد تسليم مهام ديسمبر",
      "نذكّر الجميع بمراجعة المهام المسندة وتحديث نسب التقدم أولًا بأول، وتسليم المهام قبل مواعيدها لاحتساب نقاط الالتزام بالموعد.",
      admin,
      "published",
      -2,
    ),
    make(
      "اجتماع إدارة التشغيل والتطوير",
      "اجتماع متابعة لأعضاء الإدارة لمراجعة خطة البرنامج القادم وتوزيع الأدوار التنظيمية. التفاصيل تصلكم من قادة اللجان.",
      opsLeader,
      "published",
      -4,
      { audience: { kind: "departments", departmentIds: ["ops"], roles: [] } },
    ),
    make(
      "دليل المراجعة للقادة",
      "عند مراجعة التسليمات: حدّد الساعات المعتمدة بناءً على الجهد الفعلي، واكتب ملاحظة واضحة عند طلب التعديل. الساعات المعتمدة منفصلة عن نسبة التقدم.",
      admin,
      "published",
      -6,
      {
        audience: {
          kind: "roles",
          departmentIds: [],
          roles: ["committee_leader", "dept_deputy", "dept_leader"],
        },
      },
    ),
    make("خطة الفصل القادم", "مسودة — تُستكمل بعد اجتماع القيادة.", admin, "draft", 0),
    make(
      "متميزو شهر ديسمبر",
      "نعلن قريبًا أسماء متميزي شهر ديسمبر. شكرًا لكل من صنع الأثر هذا الشهر.",
      superAdmin,
      "scheduled",
      Math.max(1, Number(monthEnd(monthKey(today)).slice(8)) - Number(today.slice(8)) + 1),
    ),
  ];
}

function buildRecognition(
  ctx: Ctx,
  s: { members: Member[]; departments: Department[]; committees: Committee[] },
  ledger: ContributionEntry[],
  settings: PortalSettings,
) {
  const periods: RecognitionPeriod[] = [];
  const entries: RecognitionEntry[] = [];
  const byName = new Map(s.members.map((m) => [normalizeName(m.fullName), m]));
  const monthNum: Record<string, string> = {
    يناير: "01",
    فبراير: "02",
    مارس: "03",
    أبريل: "04",
    مايو: "05",
    يونيو: "06",
    يوليو: "07",
    أغسطس: "08",
    سبتمبر: "09",
    أكتوبر: "10",
    نوفمبر: "11",
    ديسمبر: "12",
  };
  const officialMonth = `${featuredMonth.year}-${monthNum[featuredMonth.monthName] ?? "11"}`;
  const code = (month: string, i: number) =>
    `QMT-${month.replace("-", "").slice(2)}-${String(1000 + i * 37).slice(-4)}`;

  // 1) متميزو نوفمبر — رسمي (من صفحة /featured)
  const official: RecognitionPeriod = {
    id: `rp-${officialMonth}`,
    month: officialMonth,
    label: `${featuredMonth.monthName} ${featuredMonth.year}`,
    status: "published",
    origin: "official",
    note: "منشور رسميًا في صفحة «متميزو الشهر» بموقع قامات",
    createdAt: iso(at(monthEnd(officialMonth), 12)),
    publishedAt: iso(at(monthEnd(officialMonth), 12)),
    createdBy: null,
  };
  periods.push(official);
  let i = 0;
  for (const c of featuredDepartments) {
    const committee = s.committees.find(
      (x) =>
        normalizeName(x.name).replace(/\s+/g, "") === normalizeName(c.name).replace(/\s+/g, ""),
    );
    entries.push({
      id: `re-${officialMonth}-${++i}`,
      periodId: official.id,
      kind: "committee",
      memberId: null,
      departmentId: committee?.departmentId ?? null,
      name: c.name.replace(/\s+و\s+/g, " و"),
      title: "لجنة متميزة",
      // السجل الرسمي ينقل ما نشره الموقع فقط: بلا نص تكريم ولا رمز شهادة مختلَقين
      citation: "",
      gender: null,
      certificateCode: "",
    });
  }
  for (const p of featuredPeople) {
    const kind: RecognitionKind =
      p.group === "deputy"
        ? "deputy"
        : p.group === "member"
          ? "member"
          : /لجنة/.test(p.title)
            ? "committee_leader"
            : "leader";
    const m = byName.get(normalizeName(p.name));
    entries.push({
      id: `re-${officialMonth}-${++i}`,
      periodId: official.id,
      kind,
      memberId: m?.id ?? null,
      departmentId: m?.departmentId ?? null,
      name: p.name.trim(),
      title: p.title.trim().replace(/\s+/g, " "),
      // السجل الرسمي ينقل ما نشره الموقع فقط: بلا نص تكريم ولا رمز شهادة مختلَقين
      citation: "",
      gender: p.gender,
      certificateCode: "",
    });
  }

  // 2) أكتوبر — سجل تجريبي محسوب من لوحة الصدارة (لإظهار الأرشيف متعدد الشهور)
  const demoMonth = addMonths(officialMonth, -1);
  const demo: RecognitionPeriod = {
    id: `rp-${demoMonth}`,
    month: demoMonth,
    label: "أكتوبر 2026",
    status: "published",
    origin: "demo",
    note: "سجل تجريبي محسوب من بيانات العرض — ليس تكريمًا رسميًا",
    createdAt: iso(at(monthEnd(demoMonth), 12)),
    publishedAt: iso(at(monthEnd(demoMonth), 12)),
    createdBy: null,
  };
  periods.push(demo);
  const levels = settings.rankLevels;
  const top = (board: "members" | "leaders", n: number) =>
    buildLeaderboard({ members: s.members, ledger, month: demoMonth, board, meId: null, levels })
      .filter((r) => r.rank !== null)
      .slice(0, n);
  const deptTop = buildDepartmentBoard({
    departments: s.departments,
    members: s.members,
    ledger,
    month: demoMonth,
  })[0];
  let j = 0;
  if (deptTop)
    entries.push({
      id: `re-${demoMonth}-${++j}`,
      periodId: demo.id,
      kind: "department",
      memberId: null,
      departmentId: deptTop.departmentId,
      name: deptTop.name,
      title: "الإدارة المتميزة",
      citation: "أعلى متوسط نقاط للعضو خلال الشهر (بيانات تجريبية)",
      gender: null,
      certificateCode: code(demoMonth, j),
    });
  for (const [board, kind, n] of [
    ["leaders", "committee_leader", 2],
    ["members", "member", 4],
  ] as const) {
    for (const r of top(board, n)) {
      const m = s.members.find((x) => x.id === r.memberId)!;
      entries.push({
        id: `re-${demoMonth}-${++j}`,
        periodId: demo.id,
        kind: m.role === "dept_leader" ? "leader" : m.role === "dept_deputy" ? "deputy" : kind,
        memberId: m.id,
        departmentId: m.departmentId,
        name: m.fullName,
        title: m.position,
        citation: "ضمن الأعلى نقاطًا خلال الشهر (بيانات تجريبية)",
        gender: m.gender,
        certificateCode: code(demoMonth, j),
      });
    }
  }
  void ctx;
  return { periods, entries };
}

function buildLabs(): Lab[] {
  const icons: Lab["icon"][] = ["megaphone", "chart", "coins", "target", "cpu", "shield"];
  return fields.map((f, i) => ({
    id: `lab-${f.num}`,
    name: `مختبر ${f.name}`,
    field: f.name,
    summary: `مساحة تطبيقية قادمة لأعضاء قامات في مجال ${f.name}: تجارب عملية قصيرة وتحديات حقيقية يتعلم فيها العضو بالممارسة.`,
    status: "soon",
    icon: icons[i] ?? "cpu",
  }));
}

function buildNotifications(
  ctx: Ctx,
  members: Member[],
  tasks: Task[],
  announcements: Announcement[],
  periods: RecognitionPeriod[],
  entries: RecognitionEntry[],
): PortalNotification[] {
  const out: PortalNotification[] = [];
  const recent = addDays(ctx.today, -30);
  const push = (n: Omit<PortalNotification, "id">) => out.push({ id: ctx.id("n"), ...n });
  const readIf = (ts: string) => (ts.slice(0, 10) < addDays(ctx.today, -3) ? ts : null);
  for (const t of tasks) {
    if (!t.assigneeId) continue;
    if (t.createdAt.slice(0, 10) >= recent)
      push({
        memberId: t.assigneeId,
        type: "task_assigned",
        title: "أُسندت لك مهمة جديدة",
        body: t.title,
        link: `/portal/tasks/${t.id}`,
        readAt: t.status === "new" ? null : t.createdAt,
        createdAt: t.createdAt,
      });
    for (const r of t.reviews) {
      if (r.at.slice(0, 10) < recent) continue;
      push({
        memberId: t.assigneeId,
        type:
          r.decision === "approved"
            ? "task_approved"
            : r.decision === "rejected"
              ? "task_rejected"
              : "changes_requested",
        title:
          r.decision === "approved"
            ? "اعتُمدت مهمتك"
            : r.decision === "rejected"
              ? "لم يُعتمد تسليمك"
              : "مهمتك تحتاج إلى تعديل",
        body:
          r.decision === "approved"
            ? `+${r.awardedPoints ?? 0} نقطة · ${r.approvedHours ?? 0} ساعة · ${t.title}`
            : t.title,
        link: `/portal/tasks/${t.id}`,
        readAt: readIf(r.at),
        createdAt: r.at,
      });
    }
    if (t.status === "in_review") {
      const sub = t.submissions[t.submissions.length - 1]!;
      const member = members.find((m) => m.id === t.assigneeId);
      push({
        memberId: t.createdBy,
        type: "task_submitted",
        title: "تسليم جديد بانتظار مراجعتك",
        body: `${member?.fullName ?? ""} · ${t.title}`,
        link: `/portal/tasks/${t.id}`,
        readAt: null,
        createdAt: sub.at,
      });
    }
  }
  for (const a of announcements) {
    if (a.status !== "published" || !a.publishedAt) continue;
    for (const m of members) {
      const aud = a.audience;
      const ok =
        aud.kind === "all" ||
        (aud.kind === "departments" &&
          !!m.departmentId &&
          aud.departmentIds.includes(m.departmentId)) ||
        (aud.kind === "roles" && aud.roles.includes(m.role));
      if (!ok || m.id === a.authorId) continue;
      push({
        memberId: m.id,
        type: "announcement",
        title: "إعلان جديد",
        body: a.title,
        link: `/portal?announcement=${a.id}`,
        readAt: readIf(a.publishedAt),
        createdAt: a.publishedAt,
      });
    }
  }
  const official = periods.find((p) => p.origin === "official");
  if (official?.publishedAt)
    for (const e of entries)
      if (e.periodId === official.id && e.memberId)
        push({
          memberId: e.memberId,
          type: "recognition",
          title: "مبارك! ضمن متميزي الشهر",
          body: `متميزو شهر ${official.label}`,
          link: `/portal/recognition/${e.id}`,
          readAt: official.publishedAt,
          createdAt: official.publishedAt,
        });
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** يبني قاعدة البيانات التجريبية كاملة، نسبةً إلى تاريخ اليوم. */
export function createSeed(today = todayISO()): PortalDB {
  const ctx = makeCtx(today);
  const settings = defaultSettings();
  const structure = buildStructure(ctx);
  const { tasks, ledger, comments } = buildTasks(ctx, structure, settings);

  // تفاصيل الحسابات التجريبية حتى تظهر صفحات الملف الشخصي مكتملة
  const demoMember = structure.members.find((m) => m.email === "member@qamat.test");
  if (demoMember) {
    demoMember.bio =
      "عضوة في لجنة الابتكار والتطوير، مهتمة بتصميم التجارب وتحسين رحلة المشارك. (نبذة تجريبية)";
    demoMember.skills = ["تحليل الاحتياجات", "تصميم الورش", "العرض والتقديم"];
    demoMember.interests = ["الابتكار الاجتماعي", "تجربة المستخدم", "إدارة الفعاليات"];
    demoMember.links = { linkedin: "https://www.linkedin.com/in/qamat-demo" };
  }

  const announcements = buildAnnouncements(ctx, structure.members);
  const { periods, entries } = buildRecognition(ctx, structure, ledger, settings);
  const notifications = buildNotifications(
    ctx,
    structure.members,
    tasks,
    announcements,
    periods,
    entries,
  );
  const audit: AuditEntry[] = [
    {
      id: ctx.id("x"),
      at: new Date().toISOString(),
      actorId: null,
      action: "seed",
      entity: "data",
      entityId: null,
      summary: "تهيئة بيانات العرض التجريبي من هيكل قامات المنشور",
    },
  ];

  return {
    version: DB_VERSION,
    seededAt: new Date().toISOString(),
    seededFor: today,
    members: structure.members,
    departments: structure.departments,
    committees: structure.committees,
    tasks,
    comments,
    ledger,
    notifications,
    announcements,
    recognitionPeriods: periods,
    recognitionEntries: entries,
    labs: buildLabs(),
    labInterests: [],
    audit,
    settings,
    credentials: {},
    resetTokens: [],
    deadlineNotified: [],
  };
}
