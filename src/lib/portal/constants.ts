import type {
  EffectiveStatus,
  MembershipStatus,
  NotificationType,
  Permission,
  PointsRules,
  PortalSettings,
  Priority,
  RankLevel,
  RecognitionKind,
  Role,
} from "./types";

/* ----------------------------- ألوان الهوية ----------------------------- */

export const BRAND = {
  teal: "#19474c",
  gold: "#a88d68",
  goldStrong: "#8a7150",
  navy: "#1b264a",
  cream: "#f7f4ed",
  sage: "#5e8c80",
  ink: "#10182f",
} as const;

/**
 * لوحة الرسوم البيانية — مشتقة من هوية قامات (تيل، ذهبي، كحلي) بتشبّع أعلى قليلًا
 * حتى تتمايز الفئات. مُتحقَّق منها (نطاق الإضاءة، التشبّع، عمى الألوان، التباين)
 * على سطح البطاقة #eef3f1. تُسند بترتيب ثابت ولا تُدوَّر.
 */
export const CHART_COLORS = ["#009485", "#c4613f", "#3a5fb5", "#a9791c", "#8a5aa8"];
/** لون السلسلة الواحدة */
export const CHART_PRIMARY = "#19474c";

/* ----------------------------- الأدوار ----------------------------- */

export const ROLES: Role[] = [
  "member",
  "committee_leader",
  "dept_deputy",
  "dept_leader",
  "admin",
  "super_admin",
];

export const ROLE_LABEL: Record<Role, string> = {
  member: "عضو",
  committee_leader: "قائد لجنة",
  dept_deputy: "نائب إدارة",
  dept_leader: "قائد إدارة",
  admin: "مشرف المبادرة",
  super_admin: "قائد المبادرة",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  member: "يستلم المهام ويسلّمها ويتابع ساعاته ونقاطه",
  committee_leader: "ينشئ مهام لجنته ويراجع تسليمات أعضائها",
  dept_deputy: "يدير مهام الإدارة ويراجعها، ويرسل إعلاناتها",
  dept_leader: "يقود الإدارة: المهام والأعضاء والإعلانات والتقارير",
  admin: "إدارة شاملة لعمليات المبادرة",
  super_admin: "صلاحيات كاملة بما فيها الإعدادات العامة",
};

/* ----------------------------- الصلاحيات ----------------------------- */

export const PERMISSION_LABEL: Record<Permission, string> = {
  "tasks.create": "إنشاء المهام وإسنادها",
  "tasks.review": "مراجعة التسليمات واعتماد الساعات",
  "tasks.manage": "تعديل المهام وأرشفتها",
  "members.view_private": "الاطلاع على بيانات الأعضاء وأدائهم",
  "members.manage": "إضافة الأعضاء وتعديل بياناتهم",
  "members.manage_roles": "تغيير الأدوار",
  "departments.manage": "إدارة الإدارات واللجان",
  "announcements.manage": "إدارة الإعلانات",
  "recognition.manage": "إدارة التميز والتكريم",
  "reports.view": "عرض التقارير",
  "admin.access": "الدخول إلى لوحة التحكم",
  "settings.manage": "الإعدادات العامة",
  "audit.view": "سجل التدقيق",
  "data.export": "تصدير البيانات",
  "data.import": "الاستيراد والنسخ الاحتياطي",
};

export const PERMISSION_GROUPS: { label: string; items: Permission[] }[] = [
  { label: "المهام", items: ["tasks.create", "tasks.review", "tasks.manage"] },
  {
    label: "الأعضاء والهيكل",
    items: ["members.view_private", "members.manage", "members.manage_roles", "departments.manage"],
  },
  { label: "التواصل والتكريم", items: ["announcements.manage", "recognition.manage"] },
  {
    label: "الإدارة",
    items: [
      "admin.access",
      "reports.view",
      "settings.manage",
      "audit.view",
      "data.export",
      "data.import",
    ],
  },
];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.items);

export const DEFAULT_ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  member: [],
  committee_leader: ["tasks.create", "tasks.review", "tasks.manage"],
  dept_deputy: [
    "tasks.create",
    "tasks.review",
    "tasks.manage",
    "members.view_private",
    "announcements.manage",
    "reports.view",
    "admin.access",
  ],
  dept_leader: [
    "tasks.create",
    "tasks.review",
    "tasks.manage",
    "members.view_private",
    "members.manage",
    "announcements.manage",
    "reports.view",
    "admin.access",
    "data.export",
  ],
  admin: [
    "tasks.create",
    "tasks.review",
    "tasks.manage",
    "members.view_private",
    "members.manage",
    "members.manage_roles",
    "departments.manage",
    "announcements.manage",
    "recognition.manage",
    "reports.view",
    "admin.access",
    "audit.view",
    "data.export",
  ],
  super_admin: [...ALL_PERMISSIONS],
};

/* ----------------------------- العضوية ----------------------------- */

export const MEMBERSHIP_LABEL: Record<MembershipStatus, string> = {
  active: "نشط",
  on_leave: "في إجازة",
  inactive: "غير نشط",
  archived: "مؤرشف",
};

export const MEMBERSHIP_TONE: Record<MembershipStatus, Tone> = {
  active: "teal",
  on_leave: "gold",
  inactive: "muted",
  archived: "muted",
};

/* ----------------------------- المهام ----------------------------- */

export type Tone = "teal" | "gold" | "navy" | "muted" | "danger" | "success" | "info";

export const STATUS_LABEL: Record<EffectiveStatus, string> = {
  new: "جديدة",
  in_progress: "قيد التنفيذ",
  in_review: "بانتظار المراجعة",
  changes_requested: "تحتاج إلى تعديل",
  completed: "مكتملة",
  rejected: "مرفوضة",
  overdue: "متأخرة",
};

export const STATUS_TONE: Record<EffectiveStatus, Tone> = {
  new: "info",
  in_progress: "teal",
  in_review: "gold",
  changes_requested: "navy",
  completed: "success",
  rejected: "muted",
  overdue: "danger",
};

/** ترتيب أعمدة الكانبان */
export const KANBAN_COLUMNS: EffectiveStatus[] = [
  "new",
  "in_progress",
  "changes_requested",
  "overdue",
  "in_review",
  "completed",
];

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "منخفضة",
  medium: "متوسطة",
  high: "عالية",
  urgent: "عاجلة",
};

export const PRIORITY_TONE: Record<Priority, Tone> = {
  low: "muted",
  medium: "info",
  high: "gold",
  urgent: "danger",
};

export const PRIORITY_ORDER: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

/* ----------------------------- الإشعارات ----------------------------- */

export const NOTIFICATION_TYPES: NotificationType[] = [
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

export const NOTIFICATION_LABEL: Record<NotificationType, string> = {
  task_assigned: "مهام جديدة",
  task_submitted: "تسليمات للمراجعة",
  deadline: "مواعيد قريبة",
  task_approved: "اعتماد المهام",
  task_rejected: "رفض المهام",
  changes_requested: "طلبات التعديل",
  comment: "التعليقات",
  announcement: "الإعلانات",
  recognition: "التكريم",
  rank_up: "ترقية المستوى",
  admin: "رسائل إدارية",
};

/* ----------------------------- القواعد الافتراضية ----------------------------- */

/**
 * نظام المستويات — تجريبي وقابل للتعديل من الإعدادات.
 * لا يوجد نظام مستويات معتمد في قامات حتى الآن، والأسماء مستوحاة من اسم المبادرة
 * («قامة» أعلى مستوى، كما في شهادة «قامة الشهر»).
 */
export const DEFAULT_RANK_LEVELS: RankLevel[] = [
  {
    id: "l1",
    name: "انطلاقة",
    minPoints: 0,
    color: "#7d918c",
    description: "بداية الرحلة في قامات",
  },
  {
    id: "l2",
    name: "صاعد",
    minPoints: 100,
    color: "#5e8c80",
    description: "حضور ثابت ومساهمات منتظمة",
  },
  {
    id: "l3",
    name: "متمكّن",
    minPoints: 200,
    color: "#19474c",
    description: "إنجاز موثوق وجودة عالية",
  },
  {
    id: "l4",
    name: "مؤثّر",
    minPoints: 300,
    color: "#1b264a",
    description: "أثر واضح يتجاوز المهمة",
  },
  {
    id: "l5",
    name: "قامة",
    minPoints: 420,
    color: "#a88d68",
    description: "أعلى مستويات العطاء في المبادرة",
  },
];

export const DEFAULT_POINTS: PointsRules = {
  priorityBase: { low: 10, medium: 20, high: 30, urgent: 40 },
  perApprovedHour: 10,
  onTimeBonus: 10,
  latePenalty: 5,
};

export const DEFAULT_NOTIFICATION_TEMPLATES: PortalSettings["notificationTemplates"] = {
  task_assigned: { title: "أُسندت لك مهمة جديدة", body: "{task}" },
  task_submitted: { title: "تسليم جديد بانتظار مراجعتك", body: "{member} · {task}" },
  deadline: { title: "موعد تسليم قريب", body: "{task} · {due}" },
  task_approved: { title: "اعتُمدت مهمتك", body: "+{points} نقطة · {hours} ساعة · {task}" },
  task_rejected: { title: "لم يُعتمد تسليمك", body: "{task}" },
  changes_requested: { title: "مهمتك تحتاج إلى تعديل", body: "{task}" },
  comment: { title: "تعليق جديد على مهمة", body: "{member}: {comment}" },
  announcement: { title: "إعلان جديد", body: "{title}" },
  recognition: { title: "مبارك! ضمن متميزي الشهر", body: "{period}" },
  rank_up: { title: "ارتقيت إلى مستوى جديد", body: "مستواك الآن «{level}»" },
  admin: { title: "رسالة إدارية", body: "{body}" },
};

/* ----------------------------- التكريم ----------------------------- */

export const RECOGNITION_KIND_LABEL: Record<RecognitionKind, string> = {
  leader: "قادة الإدارات",
  deputy: "نواب الإدارات",
  committee_leader: "قادة اللجان",
  member: "الأعضاء",
  department: "الإدارات المتميزة",
  committee: "اللجان المتميزة",
};

export const RECOGNITION_ORDER: RecognitionKind[] = [
  "department",
  "committee",
  "leader",
  "deputy",
  "committee_leader",
  "member",
];

/* ----------------------------- متفرقات ----------------------------- */

export const PAGE_SIZE = 12;
export const MAX_IMAGE_PREVIEW_BYTES = 350 * 1024;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_AVATAR_BYTES = 4 * 1024 * 1024;
