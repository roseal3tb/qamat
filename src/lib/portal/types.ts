/* =========================================================================
   بوابة أعضاء قامات — نموذج البيانات
   -------------------------------------------------------------------------
   كل كيانات البوابة معرّفة هنا. الواجهة لا تعرف مصدر البيانات: تتعامل مع
   هذه الأنواع عبر عقود الخدمات (services/contracts.ts) فقط، فيمكن استبدال
   التنفيذ التجريبي بواجهة خادم حقيقية دون تعديل الصفحات.
   ========================================================================= */

/* ----------------------------- الأدوار والصلاحيات ----------------------------- */

/** أدوار البوابة — مبنية على هيكل قامات الفعلي (قيادة المبادرة ← الإدارات ← اللجان). */
export type Role =
  "member" | "committee_leader" | "dept_deputy" | "dept_leader" | "admin" | "super_admin";

export type Permission =
  | "tasks.create"
  | "tasks.review"
  | "tasks.manage"
  | "members.view_private"
  | "members.manage"
  | "members.manage_roles"
  | "departments.manage"
  | "announcements.manage"
  | "recognition.manage"
  | "reports.view"
  | "admin.access"
  | "settings.manage"
  | "audit.view"
  | "data.export"
  | "data.import";

/** نطاق عمل الدور: على مستوى المبادرة، أو الإدارة، أو اللجنة، أو الشخص نفسه. */
export type Scope = "org" | "department" | "committee" | "self";

/* ----------------------------- الأعضاء ----------------------------- */

export type MembershipStatus = "active" | "on_leave" | "inactive" | "archived";
export type Gender = "f" | "m";
export type ProfileVisibility = "members" | "department" | "leaders";
/** مصدر السجل: من الهيكل المنشور في موقع قامات، أو بيانات تجريبية، أو أُنشئ داخل البوابة. */
export type RecordSource = "roster" | "demo" | "created";

export interface SocialLinks {
  linkedin?: string | undefined;
  x?: string | undefined;
  github?: string | undefined;
  behance?: string | undefined;
  website?: string | undefined;
}

export interface PrivacyPrefs {
  visibility: ProfileVisibility;
  showEmail: boolean;
  showStats: boolean;
}

export type NotificationType =
  | "task_assigned"
  | "task_submitted"
  | "deadline"
  | "task_approved"
  | "task_rejected"
  | "changes_requested"
  | "comment"
  | "announcement"
  | "recognition"
  | "rank_up"
  | "admin";

export interface NotificationPrefs {
  /** الأنواع المفعّلة داخل البوابة */
  inApp: Record<NotificationType, boolean>;
  /** نقاط تكامل مع الخادم — تُحفظ كتفضيل فقط حتى يُربط البريد والإشعارات الفورية */
  email: boolean;
  push: boolean;
  toasts: boolean;
}

export interface AppearancePrefs {
  density: "comfortable" | "compact";
  reduceMotion: boolean;
  sidebarCollapsed: boolean;
}

export interface Member {
  id: string;
  fullName: string;
  email: string;
  gender: Gender | null;
  /** صورة شخصية (Data URL في الوضع التجريبي — رابط تخزين في الخادم لاحقًا) */
  avatar: string | null;
  role: Role;
  /** المنصب كما يظهر في الهيكل، مثل «قائدة لجنة الاستقطاب» */
  position: string;
  departmentId: string | null;
  committeeId: string | null;
  status: MembershipStatus;
  joinedAt: string;
  bio: string;
  skills: string[];
  interests: string[];
  links: SocialLinks;
  privacy: PrivacyPrefs;
  notificationPrefs: NotificationPrefs;
  appearance: AppearancePrefs;
  source: RecordSource;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/* ----------------------------- الإدارات واللجان ----------------------------- */

export interface Department {
  id: string;
  name: string;
  description: string;
  /** لون من هوية قامات */
  tint: string;
  icon: DepartmentIcon;
  leaderId: string | null;
  deputyId: string | null;
  archived: boolean;
  source: RecordSource;
  createdAt: string;
}

export type DepartmentIcon = "cpu" | "users" | "megaphone" | "share" | "settings" | "spark";

export interface Committee {
  id: string;
  departmentId: string;
  name: string;
  description: string;
  leaderId: string | null;
  deputyId: string | null;
  archived: boolean;
  source: RecordSource;
}

/* ----------------------------- المهام ----------------------------- */

export type TaskStatus =
  "new" | "in_progress" | "in_review" | "changes_requested" | "completed" | "rejected";

/** الحالة المعروضة: «متأخرة» تُشتق من الموعد النهائي ولا تُخزَّن. */
export type EffectiveStatus = TaskStatus | "overdue";

export type Priority = "low" | "medium" | "high" | "urgent";

export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
  /** معاينة الصور الصغيرة فقط (الملفات الفعلية تُرفع للتخزين عند ربط الخادم) */
  previewUrl: string | null;
  uploadedAt: string;
  uploadedBy: string;
}

export interface Submission {
  id: string;
  memberId: string;
  at: string;
  note: string;
  links: string[];
  attachments: Attachment[];
  /** ساعات إضافية يطلبها العضو فوق التقدير — تُعتمد أو تُرفض عند المراجعة */
  requestedHours: number | null;
}

export type ReviewDecision = "approved" | "changes_requested" | "rejected";

export interface Review {
  id: string;
  reviewerId: string;
  at: string;
  decision: ReviewDecision;
  feedback: string;
  approvedHours: number | null;
  awardedPoints: number | null;
}

export type TaskEventType =
  | "created"
  | "assigned"
  | "claimed"
  | "started"
  | "progress"
  | "submitted"
  | "approved"
  | "changes_requested"
  | "rejected"
  | "edited"
  | "archived"
  | "restored";

export interface TaskEvent {
  id: string;
  at: string;
  actorId: string | null;
  type: TaskEventType;
  text: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  departmentId: string;
  committeeId: string | null;
  /** null = مهمة مفتوحة يستلمها أعضاء الإدارة/اللجنة */
  assigneeId: string | null;
  /** للمهام المفتوحة: عدد المقاعد المتبقية */
  seats: number | null;
  /** المهمة المفتوحة التي استُلمت منها هذه المهمة */
  parentId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  deadline: string;
  priority: Priority;
  status: TaskStatus;
  /** تقدّم العمل (يحدّثه العضو) — منفصل تمامًا عن الساعات المعتمدة */
  progress: number;
  estimatedHours: number;
  approvedHours: number | null;
  /** النقاط المتوقعة عند الإنجاز في الموعد (من قواعد النقاط) */
  points: number;
  awardedPoints: number | null;
  attachments: Attachment[];
  submissions: Submission[];
  reviews: Review[];
  history: TaskEvent[];
  completedAt: string | null;
  archived: boolean;
  source: RecordSource;
}

export interface TaskComment {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  at: string;
}

/* ----------------------------- الساعات والنقاط ----------------------------- */

/** سجل المساهمات المعتمدة — مصدر الحقيقة للساعات والنقاط ولوحة الصدارة. */
export interface ContributionEntry {
  id: string;
  memberId: string;
  taskId: string | null;
  hours: number;
  points: number;
  date: string;
  approvedBy: string | null;
  note: string;
  kind: "task" | "adjustment";
}

export interface RankLevel {
  id: string;
  name: string;
  minPoints: number;
  color: string;
  description: string;
}

export interface PointsRules {
  priorityBase: Record<Priority, number>;
  perApprovedHour: number;
  onTimeBonus: number;
  latePenalty: number;
}

/* ----------------------------- الإشعارات والإعلانات ----------------------------- */

export interface PortalNotification {
  id: string;
  memberId: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export type AnnouncementStatus = "draft" | "scheduled" | "published" | "archived";

export interface AnnouncementAudience {
  kind: "all" | "departments" | "roles";
  departmentIds: string[];
  roles: Role[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  status: AnnouncementStatus;
  pinned: boolean;
  publishAt: string | null;
  publishedAt: string | null;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  source: RecordSource;
}

/* ----------------------------- التميز والتكريم ----------------------------- */

export type RecognitionKind =
  "leader" | "deputy" | "committee_leader" | "member" | "department" | "committee";

export interface RecognitionPeriod {
  id: string;
  /** YYYY-MM */
  month: string;
  label: string;
  status: "draft" | "published";
  /** official = منشور رسميًا في موقع قامات · demo = سجل تجريبي */
  origin: "official" | "demo";
  note: string;
  createdAt: string;
  publishedAt: string | null;
  createdBy: string | null;
}

export interface RecognitionEntry {
  id: string;
  periodId: string;
  kind: RecognitionKind;
  memberId: string | null;
  departmentId: string | null;
  /** لقطة من الاسم والمنصب وقت التكريم — لا تتغير لو تغيّر الهيكل لاحقًا */
  name: string;
  title: string;
  citation: string;
  gender: Gender | null;
  certificateCode: string;
}

/* ----------------------------- المختبرات ----------------------------- */

export type LabStatus = "soon" | "open" | "closed";

export interface Lab {
  id: string;
  name: string;
  field: string;
  summary: string;
  status: LabStatus;
  icon: "megaphone" | "chart" | "coins" | "target" | "cpu" | "shield";
}

export interface LabInterest {
  labId: string;
  memberId: string;
  at: string;
}

/* ----------------------------- التدقيق والإعدادات ----------------------------- */

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string | null;
  action: string;
  entity:
    | "member"
    | "department"
    | "committee"
    | "task"
    | "announcement"
    | "recognition"
    | "settings"
    | "auth"
    | "data";
  entityId: string | null;
  summary: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  channel: "in_app" | "email";
  subject: string;
  body: string;
}

export interface PortalSettings {
  rankLevels: RankLevel[];
  points: PointsRules;
  rolePermissions: Record<Role, Permission[]>;
  messageTemplates: MessageTemplate[];
  notificationTemplates: Record<NotificationType, { title: string; body: string }>;
  updatedAt: string;
}

/* ----------------------------- الجلسة ----------------------------- */

export interface Session {
  token: string;
  memberId: string;
  createdAt: string;
  expiresAt: string;
  remember: boolean;
  device: string;
}

export interface DemoAccount {
  email: string;
  /** كلمة مرور العرض التجريبي — تُعرض في أدوات التطوير فقط */
  password: string;
  role: Role;
  label: string;
  hint: string;
}

/* ----------------------------- عرض ومشتقات ----------------------------- */

export interface MemberStats {
  assigned: number;
  completed: number;
  pending: number;
  inReview: number;
  overdue: number;
  completionRate: number;
  hours: number;
  points: number;
  monthPoints: number;
  monthHours: number;
  level: RankLevel;
  nextLevel: RankLevel | null;
  monthRank: number | null;
  boardSize: number;
}

export interface MonthlyPoint {
  month: string;
  label: string;
  points: number;
  hours: number;
  completed: number;
}

export type Board = "members" | "leaders";

export interface LeaderRow {
  rank: number | null;
  memberId: string;
  fullName: string;
  avatar: string | null;
  departmentId: string | null;
  position: string;
  points: number | null;
  hours: number | null;
  completed: number;
  level: RankLevel;
  isMe: boolean;
}

export interface DepartmentRow {
  rank: number;
  departmentId: string;
  name: string;
  tint: string;
  members: number;
  points: number;
  hours: number;
  completed: number;
  average: number;
}

export interface DepartmentStats {
  departmentId: string;
  members: number;
  activeMembers: number;
  activeTasks: number;
  completedTasks: number;
  overdueTasks: number;
  inReview: number;
  hours: number;
  points: number;
  completionRate: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: "flag" | "clock" | "hourglass" | "mountain" | "award" | "users" | "star" | "crown";
  unlocked: boolean;
  progress: number;
  goal: number;
}

export interface ActivityItem {
  id: string;
  at: string;
  text: string;
  link: string | null;
  kind: "task" | "review" | "comment" | "recognition" | "level" | "profile";
}
