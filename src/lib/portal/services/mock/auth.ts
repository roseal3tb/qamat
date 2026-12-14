import { demoToolsEnabled } from "../../config";
import { isStrongPassword, makeCredential, randomToken, verifyCredential } from "../../crypto";
import { PortalError } from "../../errors";
import { audit, getDB, mutate, nowISO } from "../../mock/db";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../../mock/seed";
import type { Member, Session } from "../../types";
import type { AuthService } from "../contracts";
import { actor, pause, readSession, writeSession } from "./core";

const listeners = new Set<(s: Session | null) => void>();
const emit = (s: Session | null) => listeners.forEach((l) => l(s));

const HOURS = 3_600_000;

function deviceLabel(): string {
  if (typeof navigator === "undefined") return "متصفح";
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : "Linux";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Safari\//.test(ua)
        ? "Safari"
        : /Firefox\//.test(ua)
          ? "Firefox"
          : "متصفح";
  return `${browser} · ${os}`;
}

async function passwordMatches(member: Member, password: string): Promise<boolean> {
  const cred = getDB().credentials[member.id];
  // من لم يغيّر كلمة مروره يدخل بكلمة مرور العرض التجريبي
  if (!cred) return password === DEMO_PASSWORD;
  return verifyCredential(password, cred);
}

function startSession(m: Member, remember: boolean): Session {
  const session: Session = {
    token: randomToken(),
    memberId: m.id,
    createdAt: nowISO(),
    expiresAt: new Date(Date.now() + (remember ? 30 * 24 : 12) * HOURS).toISOString(),
    remember,
    device: deviceLabel(),
  };
  writeSession(session);
  mutate((d) =>
    audit(d, {
      actorId: m.id,
      action: "login",
      entity: "auth",
      entityId: m.id,
      summary: `تسجيل دخول ${m.fullName}`,
    }),
  );
  emit(session);
  return session;
}

export const mockAuth: AuthService = {
  async signIn({ email, password, remember }) {
    await pause(1.6);
    const db = getDB();
    const m = db.members.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!m || !(await passwordMatches(m, password))) throw new PortalError("invalid_credentials");
    if (m.status === "archived" || m.status === "inactive")
      throw new PortalError("account_inactive");
    return startSession(m, remember);
  },

  async signOut() {
    const s = readSession();
    writeSession(null);
    if (s)
      mutate((d) =>
        audit(d, {
          actorId: s.memberId,
          action: "logout",
          entity: "auth",
          entityId: s.memberId,
          summary: "تسجيل خروج",
        }),
      );
    emit(null);
  },

  async currentSession() {
    return readSession();
  },

  async requestPasswordReset(email) {
    await pause(1.4);
    const db = getDB();
    const m = db.members.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!m || m.status === "archived") return { devLink: null };
    const token = randomToken(20);
    mutate((d) => {
      d.resetTokens = d.resetTokens.filter(
        (t) => t.memberId !== m.id && new Date(t.expiresAt).getTime() > Date.now(),
      );
      d.resetTokens.push({
        token,
        memberId: m.id,
        expiresAt: new Date(Date.now() + HOURS).toISOString(),
        usedAt: null,
      });
      audit(d, {
        actorId: null,
        action: "password_reset_requested",
        entity: "auth",
        entityId: m.id,
        summary: `طلب إعادة تعيين كلمة المرور لـ ${m.fullName}`,
      });
    });
    // في الخادم: يُرسل الرابط بالبريد ولا يُعاد في الاستجابة
    return { devLink: `/portal/reset-password?token=${token}` };
  },

  async verifyResetToken(token) {
    await pause();
    const db = getDB();
    const t = db.resetTokens.find((x) => x.token === token);
    if (!t || t.usedAt || new Date(t.expiresAt).getTime() < Date.now())
      return { valid: false, email: null };
    return { valid: true, email: db.members.find((m) => m.id === t.memberId)?.email ?? null };
  },

  async resetPassword(token, password) {
    await pause(1.2);
    if (!isStrongPassword(password)) throw new PortalError("weak_password");
    const db = getDB();
    const t = db.resetTokens.find((x) => x.token === token);
    if (!t || t.usedAt || new Date(t.expiresAt).getTime() < Date.now())
      throw new PortalError("invalid_token");
    const cred = await makeCredential(password);
    mutate((d) => {
      d.credentials[t.memberId] = cred;
      const tt = d.resetTokens.find((x) => x.token === token);
      if (tt) tt.usedAt = nowISO();
      audit(d, {
        actorId: t.memberId,
        action: "password_reset",
        entity: "auth",
        entityId: t.memberId,
        summary: "إعادة تعيين كلمة المرور",
      });
    });
  },

  async changePassword(current, next) {
    await pause(1.2);
    const me = actor();
    if (!(await passwordMatches(me, current))) throw new PortalError("wrong_password");
    if (current === next) throw new PortalError("same_password");
    if (!isStrongPassword(next)) throw new PortalError("weak_password");
    const cred = await makeCredential(next);
    mutate((d) => {
      d.credentials[me.id] = cred;
      audit(d, {
        actorId: me.id,
        action: "password_change",
        entity: "auth",
        entityId: me.id,
        summary: "تغيير كلمة المرور",
      });
    });
  },

  async demoAccounts() {
    return DEMO_ACCOUNTS;
  },

  async signInDemo(email) {
    if (!demoToolsEnabled) throw new PortalError("forbidden");
    await pause();
    const m = getDB().members.find((x) => x.email === email);
    if (!m) throw new PortalError("not_found");
    writeSession(null);
    return startSession(m, true);
  },

  onChange(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
