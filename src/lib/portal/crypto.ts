/* =========================================================================
   كلمات المرور في الوضع التجريبي
   -------------------------------------------------------------------------
   لا تُحفظ أي كلمة مرور كنص صريح: يُحفظ ملح + بصمة PBKDF2 فقط.
   هذه محاكاة لتدفق المستخدم وليست حماية حقيقية — التحقق الفعلي مكانه الخادم.
   ========================================================================= */

const enc = new TextEncoder();

const toHex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

export function randomToken(bytes = 24): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return Array.from(a)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 120_000, hash: "SHA-256" },
    key,
    256,
  );
  return toHex(bits);
}

export async function makeCredential(password: string) {
  const salt = randomToken(16);
  return { salt, hash: await hashPassword(password, salt) };
}

export async function verifyCredential(password: string, cred: { salt: string; hash: string }) {
  return (await hashPassword(password, cred.salt)) === cred.hash;
}

/** قوة كلمة المرور: 8 أحرف على الأقل، وحرف ورقم */
export function isStrongPassword(p: string): boolean {
  return p.length >= 8 && /\d/.test(p) && /[^\d\s]/.test(p);
}
