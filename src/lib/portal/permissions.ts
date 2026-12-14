/* =========================================================================
   الصلاحيات — مصدر واحد لكل قرارات الوصول في الواجهة
   -------------------------------------------------------------------------
   • الأدوار تمنح صلاحيات (قابلة للتعديل من الإعدادات، عدا قائد المبادرة).
   • كل دور له نطاق: المبادرة كاملة، أو الإدارة، أو اللجنة، أو الشخص نفسه.
   • نفس الدوال تستخدمها الخدمات التجريبية للتحقق قبل أي تعديل، وصُممت لتطابق
     التحقق الذي يجب أن ينفّذه الخادم لاحقًا (الواجهة وحدها ليست حماية).
   ========================================================================= */
import { ALL_PERMISSIONS } from "./constants";
import type {
  AnnouncementAudience,
  Board,
  Department,
  Member,
  Permission,
  ProfileVisibility,
  Role,
  Scope,
  Task,
} from "./types";

export type RolePermissions = Record<Role, Permission[]>;

/** ترتيب الأدوار من الأدنى للأعلى — يُستخدم لمنع منح دور أعلى من دورك */
export const ROLE_RANK: Record<Role, number> = {
  member: 0,
  committee_leader: 1,
  dept_deputy: 2,
  dept_leader: 3,
  admin: 4,
  super_admin: 5,
};

export const LEADER_ROLES: Role[] = ["committee_leader", "dept_deputy", "dept_leader"];
export const ORG_ROLES: Role[] = ["admin", "super_admin"];

export function scopeOf(role: Role): Scope {
  if (role === "admin" || role === "super_admin") return "org";
  if (role === "dept_leader" || role === "dept_deputy") return "department";
  if (role === "committee_leader") return "committee";
  return "self";
}

/** لوحة الصدارة: الأعضاء في لوحة، والقادة في لوحة، وقيادة المبادرة خارج المنافسة (كما في إثمار). */
export function boardOf(role: Role): Board | null {
  if (role === "member") return "members";
  if (LEADER_ROLES.includes(role)) return "leaders";
  return null;
}

export const isLeader = (m: Pick<Member, "role"> | null | undefined) => !!m && m.role !== "member";

export function hasPermission(
  actor: Pick<Member, "role"> | null | undefined,
  perm: Permission,
  rolePermissions: RolePermissions,
): boolean {
  if (!actor) return false;
  // قائد المبادرة يملك كل الصلاحيات دائمًا — حتى لا يُقفل النظام بالخطأ.
  if (actor.role === "super_admin") return true;
  return (rolePermissions[actor.role] ?? []).includes(perm);
}

export function permissionsOf(role: Role, rolePermissions: RolePermissions): Permission[] {
  return role === "super_admin" ? [...ALL_PERMISSIONS] : (rolePermissions[role] ?? []);
}

type Placement = { departmentId: string | null; committeeId: string | null };

/** هل يقع الهدف ضمن نطاق عمل المستخدم؟ */
export function inScope(actor: Member, target: Placement): boolean {
  const scope = scopeOf(actor.role);
  if (scope === "org") return true;
  if (scope === "department")
    return !!actor.departmentId && actor.departmentId === target.departmentId;
  if (scope === "committee") return !!actor.committeeId && actor.committeeId === target.committeeId;
  return false;
}

/* ----------------------------- المهام ----------------------------- */

export function canCreateTaskIn(
  actor: Member,
  rp: RolePermissions,
  departmentId: string,
  committeeId: string | null,
): boolean {
  if (!hasPermission(actor, "tasks.create", rp)) return false;
  const scope = scopeOf(actor.role);
  if (scope === "committee") return !!committeeId && committeeId === actor.committeeId;
  return inScope(actor, { departmentId, committeeId });
}

export function canViewTask(actor: Member, rp: RolePermissions, task: Task): boolean {
  if (task.assigneeId === actor.id || task.createdBy === actor.id) return true;
  if (scopeOf(actor.role) === "org") return true;
  if (
    (hasPermission(actor, "tasks.review", rp) || hasPermission(actor, "tasks.manage", rp)) &&
    inScope(actor, task)
  )
    return true;
  // المهام المفتوحة تظهر لأعضاء الإدارة أو اللجنة المعنية
  if (task.assigneeId === null) return isOpenTaskFor(actor, task);
  return false;
}

export function isOpenTaskFor(actor: Member, task: Task): boolean {
  if (task.assigneeId !== null || task.archived) return false;
  if (task.committeeId) return actor.committeeId === task.committeeId;
  return actor.departmentId === task.departmentId;
}

export function canClaimTask(actor: Member, task: Task, today: string): boolean {
  return (
    actor.status === "active" &&
    isOpenTaskFor(actor, task) &&
    (task.seats ?? 0) > 0 &&
    task.deadline >= today
  );
}

export function canManageTask(actor: Member, rp: RolePermissions, task: Task): boolean {
  if (!hasPermission(actor, "tasks.manage", rp)) return false;
  return task.createdBy === actor.id || inScope(actor, task);
}

/** المراجعة: ضمن النطاق، ولا يراجع أحد تسليمه بنفسه. */
export function canReviewTask(actor: Member, rp: RolePermissions, task: Task): boolean {
  if (!hasPermission(actor, "tasks.review", rp)) return false;
  if (task.assigneeId === actor.id) return false;
  return inScope(actor, task) || task.createdBy === actor.id;
}

export function canWorkOnTask(actor: Member, task: Task): boolean {
  return task.assigneeId === actor.id && !task.archived;
}

/* ----------------------------- الأعضاء ----------------------------- */

export function canViewMemberPrivate(actor: Member, rp: RolePermissions, target: Member): boolean {
  if (actor.id === target.id) return true;
  return hasPermission(actor, "members.view_private", rp) && inScope(actor, target);
}

export function canManageMember(actor: Member, rp: RolePermissions, target: Member): boolean {
  if (!hasPermission(actor, "members.manage", rp)) return false;
  if (actor.id === target.id && actor.role !== "super_admin") return false;
  if (ROLE_RANK[target.role] >= ROLE_RANK[actor.role] && actor.role !== "super_admin") return false;
  return inScope(actor, target);
}

/** تغيير الدور: لا يمنح أحد دورًا يساوي دوره أو يعلوه (عدا قائد المبادرة). */
export function canAssignRole(actor: Member, rp: RolePermissions, role: Role): boolean {
  if (!hasPermission(actor, "members.manage_roles", rp)) return false;
  return actor.role === "super_admin" || ROLE_RANK[role] < ROLE_RANK[actor.role];
}

export function assignableRoles(actor: Member, rp: RolePermissions): Role[] {
  return (Object.keys(ROLE_RANK) as Role[]).filter((r) => canAssignRole(actor, rp, r));
}

/** إعدادات الخصوصية: من يرى الملف الشخصي الكامل */
export function canViewProfile(actor: Member, target: Member): boolean {
  if (actor.id === target.id || scopeOf(actor.role) === "org") return true;
  const v: ProfileVisibility = target.privacy.visibility;
  if (v === "members") return true;
  if (v === "department")
    return !!target.departmentId && target.departmentId === actor.departmentId;
  return isLeader(actor);
}

/* ----------------------------- الإدارات والإعلانات ----------------------------- */

export function canManageDepartment(actor: Member, rp: RolePermissions, dept: Department): boolean {
  if (hasPermission(actor, "departments.manage", rp)) return true;
  return (
    hasPermission(actor, "members.manage", rp) &&
    scopeOf(actor.role) === "department" &&
    actor.departmentId === dept.id
  );
}

export function canAnnounceTo(
  actor: Member,
  rp: RolePermissions,
  audience: AnnouncementAudience,
): boolean {
  if (!hasPermission(actor, "announcements.manage", rp)) return false;
  if (scopeOf(actor.role) === "org") return true;
  return (
    audience.kind === "departments" &&
    audience.departmentIds.length > 0 &&
    audience.departmentIds.every((d) => d === actor.departmentId)
  );
}

export function inAudience(member: Member, audience: AnnouncementAudience): boolean {
  if (audience.kind === "all") return true;
  if (audience.kind === "departments")
    return !!member.departmentId && audience.departmentIds.includes(member.departmentId);
  return audience.roles.includes(member.role);
}

/* ----------------------------- مسارات لوحة التحكم ----------------------------- */

export type AdminSection =
  | "overview"
  | "members"
  | "departments"
  | "tasks"
  | "announcements"
  | "recognition"
  | "reports"
  | "settings";

export function canOpenAdminSection(
  actor: Member,
  rp: RolePermissions,
  section: AdminSection,
): boolean {
  const has = (p: Permission) => hasPermission(actor, p, rp);
  if (!has("admin.access")) return false;
  switch (section) {
    case "overview":
      return true;
    case "members":
      return has("members.view_private") || has("members.manage");
    case "departments":
      return has("departments.manage") || has("members.manage") || has("reports.view");
    case "tasks":
      return has("tasks.manage") || has("tasks.review");
    case "announcements":
      return has("announcements.manage");
    case "recognition":
      return has("recognition.manage");
    case "reports":
      return has("reports.view");
    case "settings":
      return (
        has("settings.manage") || has("audit.view") || has("data.export") || has("data.import")
      );
  }
}
