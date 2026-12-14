/* =========================================================================
   إعداد واجهة البرمجة — المكان الوحيد الذي يحدد مصدر بيانات البوابة
   -------------------------------------------------------------------------
   الوضع الحالي: "mock" — خدمات تجريبية تعمل داخل المتصفح وتحفظ في localStorage.
   عند جاهزية الخادم: VITE_PORTAL_API_MODE=http و VITE_PORTAL_API_URL=https://…
   ثم يُضاف تنفيذ HTTP لعقود الخدمات (انظر BACKEND_INTEGRATION.md).
   لا تضع أي مفتاح سري هنا: كل ما يبدأ بـ VITE_ يصل إلى المتصفح.
   ========================================================================= */

const env = (import.meta.env ?? {}) as Record<string, string | boolean | undefined>;

export type ApiMode = "mock" | "http";

export const apiConfig = {
  mode: (env["VITE_PORTAL_API_MODE"] === "http" ? "http" : "mock") as ApiMode,
  baseUrl: typeof env["VITE_PORTAL_API_URL"] === "string" ? env["VITE_PORTAL_API_URL"] : "",
  /** زمن الاستجابة التجريبي — يحاكي الشبكة حتى تظهر حالات التحميل كما ستكون فعليًا */
  mockLatency: { min: 120, max: 320 },
  timeoutMs: 15_000,
} as const;

/** أدوات العرض التجريبي (حسابات الأدوار + إعادة تعيين البيانات): في بيئة التطوير، أو بتفعيل صريح. */
export const demoToolsEnabled = Boolean(env["DEV"]) || env["VITE_PORTAL_DEMO_TOOLS"] === "1";

export const isMockMode = apiConfig.mode === "mock";

/** مفاتيح التخزين المحلي للوضع التجريبي */
export const STORAGE_KEYS = {
  db: "qamat-portal-db",
  session: "qamat-portal-session",
} as const;

/**
 * نقطة التكامل مع الخادم: كل طلب HTTP يمر من هنا (المصادقة عبر ملف تعريف
 * ارتباط httpOnly يضعه الخادم — لا تُخزَّن الرموز في localStorage).
 */
export async function apiRequest<T>(
  path: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), apiConfig.timeoutMs);
  try {
    const res = await fetch(`${apiConfig.baseUrl}${path}`, {
      method: init.method ?? "GET",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: init.body === undefined ? null : JSON.stringify(init.body),
      signal: init.signal ?? controller.signal,
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
      throw Object.assign(new Error(err.message ?? res.statusText), {
        status: res.status,
        code: err.code ?? "unknown",
      });
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
