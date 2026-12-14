/* =========================================================================
   الجلسة — من المستخدم الحالي، وما صلاحياته
   ========================================================================= */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PortalError } from "./errors";
import { hasPermission, permissionsOf, type RolePermissions } from "./permissions";
import { services } from "./services";
import type { Member, Permission, PortalSettings, Session } from "./types";

type Status = "loading" | "signed-out" | "ready";

interface SessionValue {
  status: Status;
  session: Session | null;
  me: Member | null;
  settings: PortalSettings | null;
  /** آخر قيم جاهزة — للحظات الانتقال (الخروج/التبديل) قبل أن تُزال الصفحة الحالية */
  last: { me: Member; settings: PortalSettings } | null;
  signIn: (input: { email: string; password: string; remember: boolean }) => Promise<Session>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function PortalSessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    services.auth
      .currentSession()
      .then((s) => alive && setSession(s))
      .catch(() => alive && setSession(null));
    const off = services.auth.onChange((s) => {
      setSession(s);
      if (!s) qc.removeQueries({ queryKey: ["portal"] });
    });
    // أي تغيير في البيانات يحدّث كل ما يعرضه المستخدم — حتى تبقى الأقسام متسقة
    const offData = services.subscribe(() => qc.invalidateQueries({ queryKey: ["portal"] }));
    return () => {
      alive = false;
      off();
      offData();
    };
  }, [qc]);

  const meQuery = useQuery({
    queryKey: ["portal", "me", session?.memberId ?? null],
    queryFn: () => services.members.me(),
    enabled: !!session,
    retry: false,
  });
  const settingsQuery = useQuery({
    queryKey: ["portal", "settings"],
    queryFn: () => services.settings.get(),
    enabled: !!session,
    staleTime: 30_000,
  });

  // الحساب أُرشف أو أُوقف أثناء الجلسة → خروج
  useEffect(() => {
    const e = meQuery.error;
    if (e instanceof PortalError && (e.code === "account_inactive" || e.code === "not_signed_in"))
      void services.auth.signOut();
  }, [meQuery.error]);

  const signIn = useCallback(
    async (input: { email: string; password: string; remember: boolean }) => {
      const s = await services.auth.signIn(input);
      setSession(s);
      return s;
    },
    [],
  );
  const signOut = useCallback(async () => {
    await services.auth.signOut();
    setSession(null);
    qc.removeQueries({ queryKey: ["portal"] });
  }, [qc]);

  // «جاهز» فقط عندما يتوفر المستخدم والإعدادات فعليًا — حتى لا تُرسم البوابة بلا مستخدم
  // أثناء انتقالات الدخول والخروج.
  const status: Status =
    session === undefined
      ? "loading"
      : !session || meQuery.isError
        ? "signed-out"
        : meQuery.data && settingsQuery.data
          ? "ready"
          : "loading";

  const last = useRef<{ me: Member; settings: PortalSettings } | null>(null);
  useEffect(() => {
    if (status === "ready" && meQuery.data && settingsQuery.data)
      last.current = { me: meQuery.data, settings: settingsQuery.data };
  }, [status, meQuery.data, settingsQuery.data]);

  const value = useMemo<SessionValue>(
    () => ({
      status,
      session: session ?? null,
      me: status === "ready" ? (meQuery.data ?? null) : null,
      settings: status === "ready" ? (settingsQuery.data ?? null) : null,
      last:
        status === "ready" && meQuery.data && settingsQuery.data
          ? { me: meQuery.data, settings: settingsQuery.data }
          : last.current,
      signIn,
      signOut,
    }),
    [status, session, meQuery.data, settingsQuery.data, signIn, signOut],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession خارج PortalSessionProvider");
  return v;
}

/** المستخدم الحالي — يُستدعى فقط داخل البوابة بعد تسجيل الدخول */
export function useMe(): Member {
  const { me, last } = useSession();
  const value = me ?? last?.me;
  if (!value) throw new Error("useMe قبل جاهزية الجلسة");
  return value;
}

export function useSettings(): PortalSettings {
  const { settings, last } = useSession();
  const value = settings ?? last?.settings;
  if (!value) throw new Error("useSettings قبل جاهزية الجلسة");
  return value;
}

/** فحص الصلاحيات — مصدر واحد لكل الأزرار والمسارات المشروطة */
export function usePerms() {
  const me = useMe();
  const settings = useSettings();
  return useMemo(() => {
    const rp: RolePermissions = settings.rolePermissions;
    return {
      me,
      rp,
      settings,
      can: (p: Permission) => hasPermission(me, p, rp),
      list: permissionsOf(me.role, rp),
    };
  }, [me, settings]);
}
