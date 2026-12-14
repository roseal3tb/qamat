/* =========================================================================
   التحقق من المدخلات — نفس المخططات تُستخدم في النماذج وفي الخدمات
   ========================================================================= */
import { z } from "zod";
import { isStrongPassword } from "./crypto";

const required = (label: string) => z.string().trim().min(1, `${label} مطلوب`);
const optionalUrl = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^https?:\/\/\S+\.\S+/i.test(v),
    "أدخل رابطًا صحيحًا يبدأ بـ https://",
  );

export const emailSchema = z
  .string()
  .trim()
  .min(1, "البريد الإلكتروني مطلوب")
  .email("أدخل بريدًا إلكترونيًا صحيحًا");

export const passwordSchema = z
  .string()
  .min(1, "كلمة المرور مطلوبة")
  .refine(isStrongPassword, "8 أحرف على الأقل، وتحتوي حرفًا ورقمًا");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "كلمة المرور مطلوبة"),
  remember: z.boolean(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: "كلمتا المرور غير متطابقتين",
    path: ["confirm"],
  });

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "أدخل كلمة المرور الحالية"),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "كلمتا المرور غير متطابقتين",
    path: ["confirm"],
  })
  .refine((v) => v.password !== v.current, {
    message: "اختر كلمة مرور مختلفة",
    path: ["password"],
  });

const tag = z.string().trim().min(1).max(40);

export const profileSchema = z.object({
  fullName: required("الاسم").max(60, "الاسم أطول من المسموح"),
  bio: z.string().trim().max(400, "النبذة بحد أقصى 400 حرف"),
  skills: z.array(tag).max(15, "15 مهارة كحد أقصى"),
  interests: z.array(tag).max(15, "15 اهتمامًا كحد أقصى"),
  linkedin: optionalUrl,
  x: optionalUrl,
  github: optionalUrl,
  behance: optionalUrl,
  website: optionalUrl,
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const taskSchema = z
  .object({
    title: required("عنوان المهمة").max(120, "العنوان أطول من المسموح"),
    description: z.string().trim().max(2000, "الوصف بحد أقصى 2000 حرف"),
    departmentId: required("الإدارة"),
    committeeId: z.string(),
    mode: z.enum(["members", "open"]),
    assigneeIds: z.array(z.string()),
    seats: z.number().int().min(1, "مقعد واحد على الأقل").max(30, "30 مقعدًا كحد أقصى"),
    deadline: required("الموعد النهائي"),
    priority: z.enum(["low", "medium", "high", "urgent"]),
    estimatedHours: z
      .number({ invalid_type_error: "أدخل رقمًا" })
      .min(0.5, "نصف ساعة على الأقل")
      .max(80, "80 ساعة كحد أقصى"),
    points: z.number({ invalid_type_error: "أدخل رقمًا" }).int().min(0).max(1000),
  })
  .refine((v) => v.mode === "open" || v.assigneeIds.length > 0, {
    message: "اختر عضوًا واحدًا على الأقل",
    path: ["assigneeIds"],
  });
export type TaskInput = z.infer<typeof taskSchema>;

export const submissionSchema = z.object({
  note: required("ملخص ما أنجزته").max(1500, "بحد أقصى 1500 حرف"),
  links: z.array(optionalUrl).max(5),
  requestHours: z.boolean(),
  requestedHours: z.number().min(0).max(40),
});

export const reviewSchema = z
  .object({
    decision: z.enum(["approved", "changes_requested", "rejected"]),
    feedback: z.string().trim().max(1500),
    approvedHours: z.number().min(0, "لا يمكن أن تكون سالبة").max(80),
    awardedPoints: z.number().int().min(0).max(2000),
  })
  .refine((v) => v.decision === "approved" || v.feedback.length >= 3, {
    message: "اكتب ملاحظة توضّح المطلوب",
    path: ["feedback"],
  });

export const memberSchema = z.object({
  fullName: required("الاسم").max(60),
  email: emailSchema,
  gender: z.enum(["f", "m", ""]),
  role: z.enum([
    "member",
    "committee_leader",
    "dept_deputy",
    "dept_leader",
    "admin",
    "super_admin",
  ]),
  position: required("المنصب").max(80),
  departmentId: z.string(),
  committeeId: z.string(),
  status: z.enum(["active", "on_leave", "inactive", "archived"]),
  joinedAt: required("تاريخ الانضمام"),
});
export type MemberInput = z.infer<typeof memberSchema>;

export const departmentSchema = z.object({
  name: required("اسم الإدارة").max(60),
  description: z.string().trim().max(600),
  tint: z.string().regex(/^#[0-9a-f]{6}$/i, "لون غير صالح"),
  icon: z.enum(["cpu", "users", "megaphone", "share", "settings", "spark"]),
});
export type DepartmentInput = z.infer<typeof departmentSchema>;

export const announcementSchema = z
  .object({
    title: required("العنوان").max(120),
    body: required("نص الإعلان").max(3000),
    audienceKind: z.enum(["all", "departments", "roles"]),
    departmentIds: z.array(z.string()),
    roles: z.array(z.string()),
    pinned: z.boolean(),
    publishAt: z.string(),
  })
  .refine((v) => v.audienceKind !== "departments" || v.departmentIds.length > 0, {
    message: "اختر إدارة واحدة على الأقل",
    path: ["departmentIds"],
  })
  .refine((v) => v.audienceKind !== "roles" || v.roles.length > 0, {
    message: "اختر دورًا واحدًا على الأقل",
    path: ["roles"],
  });
export type AnnouncementInput = z.infer<typeof announcementSchema>;

export const commentSchema = z
  .string()
  .trim()
  .min(1, "اكتب تعليقًا")
  .max(1000, "بحد أقصى 1000 حرف");
