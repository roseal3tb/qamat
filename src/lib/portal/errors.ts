/** أخطاء البوابة — رمز ثابت يفهمه الكود، ورسالة عربية تُعرض للمستخدم. */
export type PortalErrorCode =
  | "invalid_credentials"
  | "account_inactive"
  | "session_expired"
  | "not_signed_in"
  | "forbidden"
  | "not_found"
  | "validation"
  | "invalid_token"
  | "weak_password"
  | "wrong_password"
  | "same_password"
  | "email_taken"
  | "task_closed"
  | "no_seats"
  | "already_claimed"
  | "invalid_state"
  | "file_too_big"
  | "storage_full"
  | "invalid_backup"
  | "unknown";

export const ERROR_MESSAGE: Record<PortalErrorCode, string> = {
  invalid_credentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  account_inactive: "هذا الحساب غير مفعّل حاليًا، تواصل مع قائد إدارتك",
  session_expired: "انتهت الجلسة، سجّل الدخول مرة أخرى",
  not_signed_in: "سجّل الدخول للمتابعة",
  forbidden: "ليست لديك صلاحية لهذا الإجراء",
  not_found: "لم نجد ما تبحث عنه",
  validation: "تحقق من البيانات المدخلة",
  invalid_token: "رابط إعادة التعيين غير صالح أو منتهي الصلاحية",
  weak_password: "كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي حرفًا ورقمًا",
  wrong_password: "كلمة المرور الحالية غير صحيحة",
  same_password: "اختر كلمة مرور مختلفة عن الحالية",
  email_taken: "هذا البريد مستخدم لعضو آخر",
  task_closed: "هذه المهمة مغلقة",
  no_seats: "اكتملت مقاعد هذه المهمة",
  already_claimed: "استلمت هذه المهمة مسبقًا",
  invalid_state: "لا يمكن تنفيذ هذا الإجراء في حالة المهمة الحالية",
  file_too_big: "حجم الملف أكبر من المسموح",
  storage_full: "مساحة التخزين المحلي ممتلئة، احذف بعض المرفقات أو أعد تعيين البيانات التجريبية",
  invalid_backup: "ملف النسخة الاحتياطية غير صالح",
  unknown: "حدث خطأ غير متوقع، حاول مرة أخرى",
};

export class PortalError extends Error {
  readonly code: PortalErrorCode;
  constructor(code: PortalErrorCode, message?: string) {
    super(message ?? ERROR_MESSAGE[code]);
    this.code = code;
    this.name = "PortalError";
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof PortalError) return e.message;
  if (e instanceof Error && e.message) return ERROR_MESSAGE.unknown;
  return ERROR_MESSAGE.unknown;
}
