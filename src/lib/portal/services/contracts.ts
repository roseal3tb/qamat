/* =========================================================================
   عقود الخدمات — الواجهة تعتمد على هذه الواجهات فقط
   -------------------------------------------------------------------------
   التنفيذ الحالي تجريبي (services/mock). لربط الخادم: اكتب تنفيذًا يطابق
   نفس العقود باستخدام apiRequest() من config.ts، وبدّله في services/index.ts.
   كل دالة موثّقة بنقطة النهاية المقترحة في BACKEND_INTEGRATION.md.
   ========================================================================= */
import type {
  ActivityItem,
  Achievement,
  Announcement,
  AnnouncementAudience,
  AuditEntry,
  Attachment,
  Board,
  Committee,
  DemoAccount,
  Department,
  DepartmentIcon,
  DepartmentRow,
  DepartmentStats,
  Gender,
  Lab,
  LeaderRow,
  Member,
  MembershipStatus,
  MemberStats,
  MessageTemplate,
  MonthlyPoint,
  NotificationPrefs,
  PointsRules,
  PortalNotification,
  PortalSettings,
  PrivacyPrefs,
  AppearancePrefs,
  Priority,
  RankLevel,
  RecognitionEntry,
  RecognitionKind,
  RecognitionPeriod,
  ReviewDecision,
  Role,
  Permission,
  Session,
  SocialLinks,
  Task,
  TaskComment,
  NotificationType,
} from "../types";

/* ----------------------------- المصادقة ----------------------------- */

export interface AuthService {
  /** POST /auth/login */
  signIn(input: { email: string; password: string; remember: boolean }): Promise<Session>;
  /** POST /auth/logout */
  signOut(): Promise<void>;
  /** GET /auth/session */
  currentSession(): Promise<Session | null>;
  /** POST /auth/password/forgot — يرد بنفس الطريقة دائمًا حتى لا يكشف وجود الحساب */
  requestPasswordReset(email: string): Promise<{ devLink: string | null }>;
  /** GET /auth/password/reset/:token */
  verifyResetToken(token: string): Promise<{ valid: boolean; email: string | null }>;
  /** POST /auth/password/reset */
  resetPassword(token: string, password: string): Promise<void>;
  /** POST /auth/password/change */
  changePassword(current: string, next: string): Promise<void>;
  /** حسابات العرض التجريبي فقط — لا تُنفَّذ في الخادم */
  demoAccounts(): Promise<DemoAccount[]>;
  /** دخول سريع بحساب تجريبي (أدوات التطوير فقط) — لا يُنفَّذ في الخادم */
  signInDemo(email: string): Promise<Session>;
  onChange(listener: (s: Session | null) => void): () => void;
}

/* ----------------------------- الأعضاء ----------------------------- */

export interface MemberFilter {
  q?: string | undefined;
  departmentId?: string | undefined;
  committeeId?: string | undefined;
  role?: Role | undefined;
  status?: MembershipStatus | undefined;
  includeArchived?: boolean | undefined;
}

export interface ProfilePatch {
  fullName: string;
  bio: string;
  skills: string[];
  interests: string[];
  links: SocialLinks;
  avatar?: string | null | undefined;
}

export interface MemberUpsert {
  fullName: string;
  email: string;
  gender: Gender | null;
  role: Role;
  position: string;
  departmentId: string | null;
  committeeId: string | null;
  status: MembershipStatus;
  joinedAt: string;
}

export interface ImportResult {
  created: number;
  updated: number;
  skipped: { row: number; reason: string }[];
}

export interface MembersService {
  /** GET /me */
  me(): Promise<Member>;
  /** GET /members?… — يحترم إعدادات الخصوصية ونطاق المستخدم */
  list(filter?: MemberFilter): Promise<Member[]>;
  /** GET /members/:id */
  get(id: string): Promise<Member | null>;
  /** PATCH /me/profile */
  updateProfile(patch: ProfilePatch): Promise<Member>;
  /** PATCH /me/preferences */
  updatePreferences(patch: {
    privacy?: PrivacyPrefs | undefined;
    notificationPrefs?: NotificationPrefs | undefined;
    appearance?: AppearancePrefs | undefined;
  }): Promise<Member>;
  /** POST /members */
  create(input: MemberUpsert): Promise<Member>;
  /** PATCH /members/:id */
  update(id: string, input: MemberUpsert): Promise<Member>;
  /** PATCH /members/:id/status */
  setStatus(id: string, status: MembershipStatus): Promise<void>;
  /** POST /members/import */
  importMembers(rows: MemberUpsert[]): Promise<ImportResult>;
  /** GET /members/:id/stats */
  stats(id: string): Promise<MemberStats>;
  /** GET /members/:id/monthly */
  monthly(id: string, months: number): Promise<MonthlyPoint[]>;
  /** GET /members/:id/activity */
  activity(id: string): Promise<ActivityItem[]>;
  /** GET /members/:id/achievements */
  achievements(id: string): Promise<Achievement[]>;
  /** GET /members/:id/contributions */
  contributions(id: string): Promise<
    {
      id: string;
      date: string;
      hours: number;
      points: number;
      note: string;
      taskId: string | null;
    }[]
  >;
}

/* ----------------------------- الإدارات ----------------------------- */

export interface DepartmentUpsert {
  name: string;
  description: string;
  tint: string;
  icon: DepartmentIcon;
}

export interface DepartmentsService {
  /** GET /departments */
  list(includeArchived?: boolean): Promise<Department[]>;
  /** GET /committees */
  committees(): Promise<Committee[]>;
  /** GET /departments/:id */
  get(id: string): Promise<Department | null>;
  /** POST /departments */
  create(input: DepartmentUpsert): Promise<Department>;
  /** PATCH /departments/:id */
  update(id: string, input: DepartmentUpsert): Promise<Department>;
  /** PATCH /departments/:id/archive */
  setArchived(id: string, archived: boolean): Promise<void>;
  /** PUT /departments/:id/leadership */
  setLeadership(id: string, leaderId: string | null, deputyId: string | null): Promise<void>;
  /** POST /departments/:id/committees */
  saveCommittee(input: {
    id?: string | undefined;
    departmentId: string;
    name: string;
    description: string;
    leaderId: string | null;
  }): Promise<Committee>;
  /** PUT /departments/:id/members */
  assignMembers(id: string, memberIds: string[], committeeId: string | null): Promise<void>;
  /** GET /departments/:id/stats */
  stats(id: string, month?: string): Promise<DepartmentStats>;
  /** GET /departments/:id/monthly */
  monthly(id: string, months: number): Promise<MonthlyPoint[]>;
}

/* ----------------------------- المهام ----------------------------- */

export interface TaskQuery {
  scope: "mine" | "open" | "review" | "managed" | "all";
  q?: string | undefined;
  departmentId?: string | undefined;
  committeeId?: string | undefined;
  assigneeId?: string | undefined;
  includeArchived?: boolean | undefined;
}

export interface TaskCreate {
  title: string;
  description: string;
  departmentId: string;
  committeeId: string | null;
  /** أسماء الأعضاء: مهمة مستقلة لكل عضو. فارغة = مهمة مفتوحة للاستلام */
  assigneeIds: string[];
  seats: number | null;
  deadline: string;
  priority: Priority;
  estimatedHours: number;
  points: number;
  attachments: Attachment[];
}

export interface TaskUpdate {
  title: string;
  description: string;
  deadline: string;
  priority: Priority;
  estimatedHours: number;
  points: number;
  assigneeId: string | null;
  committeeId: string | null;
}

export interface SubmissionInput {
  note: string;
  links: string[];
  attachments: Attachment[];
  requestedHours: number | null;
}

export interface ReviewInput {
  decision: ReviewDecision;
  feedback: string;
  approvedHours: number;
  awardedPoints: number;
}

export interface TasksService {
  /** GET /tasks?scope=… */
  list(query: TaskQuery): Promise<Task[]>;
  /** GET /tasks/:id */
  get(id: string): Promise<Task | null>;
  /** POST /tasks — يعيد معرّفات المهام المنشأة */
  create(input: TaskCreate): Promise<string[]>;
  /** PATCH /tasks/:id */
  update(id: string, input: TaskUpdate): Promise<Task>;
  /** POST /tasks/:id/claim — يعيد معرّف المهمة المسندة للمستخدم */
  claim(id: string): Promise<string>;
  /** POST /tasks/:id/start */
  start(id: string): Promise<void>;
  /** PATCH /tasks/:id/progress */
  updateProgress(id: string, progress: number, note: string): Promise<void>;
  /** POST /tasks/:id/submissions */
  submit(id: string, input: SubmissionInput): Promise<void>;
  /** POST /tasks/:id/reviews */
  review(id: string, input: ReviewInput): Promise<void>;
  /** PATCH /tasks/:id/archive */
  setArchived(id: string, archived: boolean): Promise<void>;
  /** POST /uploads — في الوضع التجريبي تُحفظ معاينة الصور الصغيرة فقط */
  upload(file: File): Promise<Attachment>;
  /** GET /tasks/:id/comments */
  comments(id: string): Promise<TaskComment[]>;
  /** POST /tasks/:id/comments */
  addComment(id: string, body: string): Promise<void>;
  /** DELETE /comments/:id */
  deleteComment(commentId: string): Promise<void>;
}

/* ----------------------------- الإشعارات ----------------------------- */

export interface NotificationsService {
  /** GET /notifications */
  list(): Promise<PortalNotification[]>;
  /** POST /notifications/read */
  markRead(ids: string[] | "all"): Promise<void>;
  /** DELETE /notifications/:id */
  remove(ids: string[]): Promise<void>;
  /** يُنشئ تذكيرات المواعيد وينشر الإعلانات المجدولة — مهمة مجدولة في الخادم لاحقًا */
  sync(): Promise<void>;
}

/* ----------------------------- لوحة الصدارة ----------------------------- */

export interface LeaderboardService {
  /** GET /leaderboard/members?month=&board= */
  members(month: string, board: Board): Promise<LeaderRow[]>;
  /** GET /leaderboard/departments?month= */
  departments(month: string): Promise<DepartmentRow[]>;
  /** GET /me/rank-history */
  history(
    months: number,
  ): Promise<{ month: string; label: string; rank: number | null; points: number; size: number }[]>;
  /** الشهور المتاحة في السجل */
  months(): Promise<string[]>;
}

/* ----------------------------- التكريم ----------------------------- */

export interface RecognitionEntryInput {
  kind: RecognitionKind;
  memberId: string | null;
  departmentId: string | null;
  name: string;
  title: string;
  citation: string;
}

export interface RecognitionService {
  /** GET /recognition/periods */
  periods(): Promise<RecognitionPeriod[]>;
  /** GET /recognition/entries?period= */
  entries(periodId?: string): Promise<RecognitionEntry[]>;
  /** GET /recognition/entries/:id */
  entry(id: string): Promise<{ entry: RecognitionEntry; period: RecognitionPeriod } | null>;
  /** POST /recognition/periods — شهر جديد لا يستبدل الشهور السابقة */
  createPeriod(month: string): Promise<RecognitionPeriod>;
  /** POST /recognition/periods/:id/entries */
  addEntry(periodId: string, input: RecognitionEntryInput): Promise<RecognitionEntry>;
  /** DELETE /recognition/entries/:id */
  removeEntry(id: string): Promise<void>;
  /** POST /recognition/periods/:id/publish */
  publish(periodId: string): Promise<void>;
  /** POST /recognition/periods/:id/suggest — اقتراح من لوحة الصدارة */
  suggest(periodId: string): Promise<number>;
}

/* ----------------------------- الإعلانات ----------------------------- */

export interface AnnouncementUpsert {
  title: string;
  body: string;
  audience: AnnouncementAudience;
  pinned: boolean;
  /** فارغ = مسودة · "now" = نشر فوري · تاريخ ISO = جدولة */
  publish: "draft" | "now" | string;
}

export interface AnnouncementsService {
  /** GET /announcements/feed — المنشورة الموجهة للمستخدم */
  feed(): Promise<Announcement[]>;
  /** GET /announcements — للإدارة */
  manage(): Promise<Announcement[]>;
  /** POST /announcements · PATCH /announcements/:id */
  save(id: string | null, input: AnnouncementUpsert): Promise<Announcement>;
  /** PATCH /announcements/:id/archive */
  archive(id: string): Promise<void>;
  /** DELETE /announcements/:id */
  remove(id: string): Promise<void>;
}

/* ----------------------------- الإعدادات ----------------------------- */

export interface SettingsService {
  /** GET /settings */
  get(): Promise<PortalSettings>;
  /** PUT /settings/rank-levels */
  updateRankLevels(levels: RankLevel[]): Promise<void>;
  /** PUT /settings/points */
  updatePoints(rules: PointsRules): Promise<void>;
  /** PUT /settings/role-permissions */
  updateRolePermissions(map: Record<Role, Permission[]>): Promise<void>;
  /** PUT /settings/templates */
  updateTemplates(input: {
    messageTemplates: MessageTemplate[];
    notificationTemplates: Record<NotificationType, { title: string; body: string }>;
  }): Promise<void>;
  /** GET /admin/backup */
  exportBackup(): Promise<unknown>;
  /** POST /admin/restore */
  restoreBackup(data: unknown): Promise<void>;
  /** وضع العرض التجريبي فقط */
  resetDemo(): Promise<void>;
  /** POST /admin/messages — رسالة إدارية داخل البوابة */
  sendAdminMessage(input: {
    title: string;
    body: string;
    audience: AnnouncementAudience;
  }): Promise<number>;
}

/* ----------------------------- التقارير ----------------------------- */

export interface OverviewReport {
  members: number;
  activeMembers: number;
  departments: number;
  pendingTasks: number;
  inReview: number;
  completedTasks: number;
  overdueTasks: number;
  hours: number;
  points: number;
  engagement: number;
  monthly: MonthlyPoint[];
  byDepartment: (DepartmentStats & { name: string; tint: string })[];
  statusBreakdown: { status: string; count: number }[];
}

export interface MemberReportRow {
  memberId: string;
  fullName: string;
  departmentId: string | null;
  committeeId: string | null;
  role: Role;
  status: MembershipStatus;
  assigned: number;
  completed: number;
  overdue: number;
  inReview: number;
  hours: number;
  points: number;
  completionRate: number;
  level: string;
}

export interface ReportsService {
  /** GET /reports/overview?from=&to= — ضمن نطاق المستخدم */
  overview(month?: string): Promise<OverviewReport>;
  /** GET /reports/members?month= */
  members(month?: string): Promise<MemberReportRow[]>;
  /** GET /audit */
  audit(): Promise<AuditEntry[]>;
  /** GET /export/:entity */
  dataset(entity: ExportEntity): Promise<Record<string, unknown>[]>;
}

export type ExportEntity =
  | "members"
  | "departments"
  | "tasks"
  | "contributions"
  | "announcements"
  | "recognition"
  | "notifications";

/* ----------------------------- المختبرات ----------------------------- */

export interface LabsService {
  /** GET /labs */
  list(): Promise<(Lab & { interested: boolean; interestCount: number })[]>;
  /** POST/DELETE /labs/:id/interest */
  toggleInterest(id: string): Promise<boolean>;
}

export interface PortalServices {
  auth: AuthService;
  members: MembersService;
  departments: DepartmentsService;
  tasks: TasksService;
  notifications: NotificationsService;
  leaderboard: LeaderboardService;
  recognition: RecognitionService;
  announcements: AnnouncementsService;
  settings: SettingsService;
  reports: ReportsService;
  labs: LabsService;
  /** إشعار الواجهة بأي تغيير في البيانات (للتحديث الفوري) */
  subscribe(listener: () => void): () => void;
}
