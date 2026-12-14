import {
  Navigate,
  Outlet,
  createFileRoute,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { AuthLayout } from "@/components/portal/auth/AuthLayout";
import { PortalShell } from "@/components/portal/layout/PortalShell";
import { PortalSplash } from "@/components/portal/layout/PortalSplash";
import { useMounted } from "@/components/portal/ui/kit";
import { PortalSessionProvider, useSession } from "@/lib/portal/session";
import portalCss from "../styles/portal.css?url";

/* =========================================================================
   بوابة الأعضاء — /portal
   الجلسة تعيش في المتصفح، فالبوابة تُرسم على جهة العميل:
   تحميل ← (غير مسجل → صفحة الدخول) ← البوابة.
   ========================================================================= */

const AUTH_PATHS = ["/portal/login", "/portal/forgot-password", "/portal/reset-password"];

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [
      { title: "بوابة الأعضاء | قامات — QAMAT" },
      {
        name: "description",
        content: "بوابة أعضاء مبادرة قامات: المهام، وساعات المساهمة، ولوحة الصدارة، ومجتمع قامات.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#19474c" },
    ],
    links: [{ rel: "stylesheet", href: portalCss }],
  }),
  component: PortalRoute,
});

function PortalRoute() {
  return (
    <PortalSessionProvider>
      <Gate />
    </PortalSessionProvider>
  );
}

function Gate() {
  const mounted = useMounted();
  const { status } = useSession();
  const location = useRouterState({ select: (s) => s.location });
  const path = location.pathname.replace(/\/$/, "") || "/portal";
  const isAuthPage = AUTH_PATHS.includes(path);

  if (!mounted || status === "loading") return <PortalSplash />;

  if (isAuthPage) {
    // المستخدم المسجل لا يحتاج صفحة الدخول
    if (status === "ready" && path === "/portal/login") {
      const redirect = new URLSearchParams(location.searchStr).get("redirect");
      return (
        <RedirectTo href={redirect && redirect.startsWith("/portal") ? redirect : "/portal"} />
      );
    }
    return (
      <AuthLayout>
        <Outlet />
      </AuthLayout>
    );
  }

  if (status === "signed-out") {
    const target = location.pathname + location.searchStr;
    return (
      <Navigate
        to="/portal/login"
        search={{ redirect: target === "/portal" ? undefined : target }}
        replace
      />
    );
  }

  return (
    <PortalShell>
      <Outlet />
    </PortalShell>
  );
}

/** تحويل إلى رابط كامل (مسار + استعلام) بعد تسجيل الدخول */
function RedirectTo({ href }: { href: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ href, replace: true });
  }, [href, navigate]);
  return <PortalSplash />;
}
