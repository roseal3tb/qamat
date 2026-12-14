/* =========================================================================
   هيكل البوابة: شريط جانبي (سطح المكتب)، رأس + شريط سفلي + «المزيد» (الجوال)
   ========================================================================= */
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutGroup, MotionConfig, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronLeft,
  ExternalLink,
  LayoutGrid,
  LogOut,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { ROLE_LABEL } from "@/lib/portal/constants";
import { todayISO, weekdayDate } from "@/lib/portal/dates";
import { canOpenAdminSection } from "@/lib/portal/permissions";
import {
  useAnnouncementsFeed,
  useDirectory,
  useNotifications,
  useTasks,
} from "@/lib/portal/queries";
import { isDemoData, services } from "@/lib/portal/services";
import { usePerms, useSession } from "@/lib/portal/session";
import { cn } from "@/lib/utils";
import { Avatar, QamatMark } from "../ui/kit";
import { DemoToolbar } from "./DemoToolbar";
import { ADMIN_NAV, MEMBER_NAV, isActive, titleFor, type NavItem } from "./nav";
import { NotificationBell } from "./NotificationBell";

function useBadges() {
  const { me, can } = usePerms();
  const mine = useTasks({ scope: "mine" });
  const review = useTasks({ scope: "review" }, can("tasks.review"));
  const notes = useNotifications();
  const unread = (notes.data ?? []).filter((n) => !n.readAt).length;
  const todo = (mine.data ?? []).filter(
    (t) => t.status === "changes_requested" || t.status === "new",
  ).length;
  void me;
  return {
    "/portal/tasks": todo + (review.data?.length ?? 0),
    "/portal/notifications": unread,
  } as Record<string, number>;
}

function useAdminNav() {
  const { me, rp } = usePerms();
  return ADMIN_NAV.filter((n) => canOpenAdminSection(me, rp, n.section));
}

export function PortalShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { me } = usePerms();
  const [collapsed, setCollapsed] = useState(me.appearance.sidebarCollapsed);
  const [more, setMore] = useState(false);
  const badges = useBadges();
  const admin = useAdminNav();
  useEffect(() => setMore(false), [path]);
  useNotificationToasts();
  useScheduledSync();
  // تحميل مسبق للإعلانات حتى تظهر فورًا في الرئيسية
  useAnnouncementsFeed();

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    void services.members.updatePreferences({
      appearance: { ...me.appearance, sidebarCollapsed: next },
    });
  };

  return (
    <MotionConfig reducedMotion={me.appearance.reduceMotion ? "always" : "user"}>
      <div
        className="qp-root"
        data-collapsed={collapsed}
        data-density={me.appearance.density}
        data-reduce-motion={me.appearance.reduceMotion}
      >
        <a
          href="#qp-main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          تخطَّ إلى المحتوى
        </a>
        <Sidebar
          path={path}
          collapsed={collapsed}
          onToggle={toggleCollapsed}
          badges={badges}
          admin={admin}
        />
        <MobileHeader path={path} onMore={() => setMore(true)} />
        <main
          id="qp-main"
          className="qp-main relative pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-12"
        >
          <div className="mx-auto w-full max-w-[1240px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-5">
            <DesktopTopbar />
            <div key={path} className="qp-page-in">
              {children}
            </div>
          </div>
        </main>
        <Dock path={path} badges={badges} onMore={() => setMore(true)} />
        <MoreSheet path={path} open={more} onOpenChange={setMore} badges={badges} admin={admin} />
        <DemoToolbar />
        <Toaster
          dir="rtl"
          position="top-center"
          richColors={false}
          closeButton
          toastOptions={{ style: { fontFamily: "inherit" } }}
        />
      </div>
    </MotionConfig>
  );
}

/* ----------------------------- الشريط الجانبي ----------------------------- */

function Sidebar({
  path,
  collapsed,
  onToggle,
  badges,
  admin,
}: {
  path: string;
  collapsed: boolean;
  onToggle: () => void;
  badges: Record<string, number>;
  admin: NavItem[];
}) {
  const { me } = usePerms();
  const { signOut } = useSession();
  const { dir } = useDirectory();
  const inAdmin = path.startsWith("/portal/admin");
  const [adminOpen, setAdminOpen] = useState(inAdmin);
  useEffect(() => {
    if (inAdmin) setAdminOpen(true);
  }, [inAdmin]);
  const dept = dir?.department(me.departmentId);
  return (
    <aside
      className="qp-sidebar hidden lg:flex"
      data-collapsed={collapsed}
      aria-label="التنقل الرئيسي"
    >
      <div
        className={cn("flex items-center gap-3 px-4 pb-3 pt-5", collapsed && "justify-center px-2")}
      >
        <Link
          to="/portal"
          className="flex min-w-0 items-center gap-3"
          aria-label="بوابة أعضاء قامات — الرئيسية"
        >
          <QamatMark gold className="size-11 shrink-0" />
          {!collapsed && (
            <span className="min-w-0">
              <b className="block text-[15px] leading-6 text-[#f7f4ed]">قامات</b>
              <span className="block text-[11px] tracking-wide text-[rgba(242,237,226,0.6)]">
                بوابة الأعضاء
              </span>
            </span>
          )}
        </Link>
      </div>
      <div className="mx-4 h-px bg-[linear-gradient(90deg,transparent,rgba(168,141,104,0.5),transparent)]" />

      <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 [scrollbar-width:none]">
        <LayoutGroup id="qp-side">
          <ul className="flex flex-col gap-0.5">
            {MEMBER_NAV.map((n) => (
              <li key={n.to}>
                <SideLink
                  item={n}
                  active={isActive(path, n)}
                  collapsed={collapsed}
                  badge={badges[n.to]}
                />
              </li>
            ))}
          </ul>
          {admin.length > 0 && (
            <div className="mt-4">
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => setAdminOpen((o) => !o)}
                  aria-expanded={adminOpen}
                  className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[rgba(201,171,126,0.9)] hover:bg-white/5"
                >
                  لوحة التحكم
                  <ChevronDown
                    className={cn("size-3.5 transition-transform", adminOpen && "rotate-180")}
                  />
                </button>
              ) : (
                <div className="mx-auto mb-2 h-px w-8 bg-[rgba(201,171,126,0.4)]" />
              )}
              {(adminOpen || collapsed) && (
                <ul className="flex flex-col gap-0.5">
                  {admin.map((n) => (
                    <li key={n.to}>
                      <SideLink item={n} active={isActive(path, n)} collapsed={collapsed} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </LayoutGroup>
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          to="/portal/profile"
          className={cn(
            "flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/5",
            collapsed && "justify-center",
          )}
          aria-label="حسابي"
        >
          <Avatar name={me.fullName} src={me.avatar} size={38} ring="#c9ab7e" />
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <b className="block truncate text-[13px] text-[#f7f4ed]">{me.fullName}</b>
              <span className="block truncate text-[11px] text-[rgba(242,237,226,0.6)]">
                {dept?.name ?? ROLE_LABEL[me.role]}
              </span>
            </span>
          )}
        </Link>
        <div
          className={cn("mt-2 flex gap-1", collapsed ? "flex-col items-center" : "items-center")}
        >
          <button
            type="button"
            onClick={onToggle}
            className="grid size-9 place-items-center rounded-xl text-[rgba(242,237,226,0.7)] hover:bg-white/5 hover:text-white"
            aria-label={collapsed ? "توسيع الشريط الجانبي" : "طي الشريط الجانبي"}
            title={collapsed ? "توسيع" : "طي"}
          >
            {collapsed ? (
              <PanelRightOpen className="size-[18px]" />
            ) : (
              <PanelRightClose className="size-[18px]" />
            )}
          </button>
          <a
            href="/"
            className="grid size-9 place-items-center rounded-xl text-[rgba(242,237,226,0.7)] hover:bg-white/5 hover:text-white"
            aria-label="الموقع الرئيسي"
            title="الموقع الرئيسي"
          >
            <ExternalLink className="size-[17px]" />
          </a>
          <button
            type="button"
            onClick={() => void signOut()}
            className={cn(
              "flex h-9 items-center justify-center gap-2 rounded-xl px-2.5 text-[13px] text-[#e9b5a4] hover:bg-white/5",
              !collapsed && "ms-auto",
            )}
            aria-label="تسجيل الخروج"
          >
            <LogOut className="size-[17px]" />
            {!collapsed && "خروج"}
          </button>
        </div>
      </div>
    </aside>
  );
}

function SideLink({
  item,
  active,
  collapsed,
  badge,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  badge?: number | undefined;
}) {
  return (
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      className={cn("qp-nav-link", collapsed && "justify-center px-0")}
      title={collapsed ? item.label : undefined}
    >
      {active && (
        <motion.span
          layoutId="qp-side-pill"
          className="qp-nav-pill"
          transition={{ type: "spring", stiffness: 420, damping: 38 }}
        />
      )}
      <span className="relative">
        <item.icon className="size-[19px]" aria-hidden />
        {collapsed && !!badge && (
          <span className="absolute -end-1.5 -top-1.5 size-2.5 rounded-full bg-[#c9ab7e] ring-2 ring-[#19474c]" />
        )}
      </span>
      {!collapsed && <span className="relative truncate">{item.label}</span>}
      {!collapsed && !!badge && (
        <span className="qp-nav-badge relative">{badge > 99 ? "99+" : badge}</span>
      )}
      {collapsed && <span className="sr-only">{item.label}</span>}
    </Link>
  );
}

function DesktopTopbar() {
  const { me } = usePerms();
  return (
    <div className="mb-6 hidden items-center justify-between gap-4 lg:flex">
      <p className="text-[13px] text-muted-foreground">{weekdayDate(todayISO())}</p>
      <div className="flex items-center gap-2">
        {isDemoData && (
          <span className="me-1 inline-flex items-center gap-1.5 rounded-full border border-[rgba(168,141,104,0.35)] bg-[var(--qp-gold-soft)] px-3 py-1 text-[11.5px] font-medium text-accent-strong">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            نسخة تجريبية · بيانات العرض
          </span>
        )}
        <NotificationBell />
        <Link to="/portal/profile" className="rounded-full p-0.5" aria-label="حسابي">
          <Avatar name={me.fullName} src={me.avatar} size={38} ring="#a88d68" />
        </Link>
      </div>
    </div>
  );
}

/* ----------------------------- الجوال ----------------------------- */

function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        if (Math.abs(y - last) > 8) {
          setHidden(y > last && y > 90);
          last = y;
        }
      });
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return hidden;
}

function MobileHeader({ path, onMore }: { path: string; onMore: () => void }) {
  const { me } = usePerms();
  const hidden = useHideOnScroll();
  return (
    <header
      className="qp-mobile-header pt-[env(safe-area-inset-top)] lg:hidden"
      data-hidden={hidden}
    >
      <div className="flex h-14 items-center justify-between gap-3 px-4">
        <Link
          to="/portal"
          className="flex min-w-0 items-center gap-2.5"
          aria-label="بوابة أعضاء قامات"
        >
          <QamatMark className="size-9 shrink-0 text-primary" />
          <span className="min-w-0">
            <b className="block truncate text-[15px] leading-5">{titleFor(path)}</b>
            <span className="block text-[10.5px] text-muted-foreground">
              بوابة أعضاء قامات
              {isDemoData && <span className="text-accent-strong"> · نسخة تجريبية</span>}
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <NotificationBell />
          <button
            type="button"
            onClick={onMore}
            className="rounded-full p-0.5"
            aria-label="حسابي والمزيد"
          >
            <Avatar name={me.fullName} src={me.avatar} size={36} ring="#a88d68" />
          </button>
        </div>
      </div>
    </header>
  );
}

function Dock({
  path,
  badges,
  onMore,
}: {
  path: string;
  badges: Record<string, number>;
  onMore: () => void;
}) {
  const primary = MEMBER_NAV.filter((n) => n.primary);
  const moreActive = !primary.some((n) => isActive(path, n));
  const moreBadge = MEMBER_NAV.filter((n) => !n.primary).reduce(
    (a, n) => a + (badges[n.to] ?? 0),
    0,
  );
  return (
    <nav className="qp-dock flex lg:hidden" aria-label="التنقل السريع">
      <LayoutGroup id="qp-dock">
        {primary.map((n) => {
          const active = isActive(path, n);
          return (
            <Link
              key={n.to}
              to={n.to}
              aria-current={active ? "page" : undefined}
              className="qp-tap"
            >
              {active && (
                <motion.span
                  layoutId="qp-dock-pill"
                  className="qp-nav-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <span className="relative">
                <n.icon className="size-5" aria-hidden />
                {!!badges[n.to] && <DotBadge n={badges[n.to]!} />}
              </span>
              <span className="relative">{n.label === "لوحة الصدارة" ? "الصدارة" : n.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          data-active={moreActive}
          className="qp-tap"
          aria-haspopup="dialog"
          aria-label={moreBadge ? `المزيد (${moreBadge} جديد)` : "المزيد"}
        >
          {moreActive && (
            <motion.span
              layoutId="qp-dock-pill"
              className="qp-nav-pill"
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
            />
          )}
          <span className="relative">
            <LayoutGrid className="size-5" aria-hidden />
            {moreBadge > 0 && <DotBadge n={moreBadge} />}
          </span>
          <span className="relative">المزيد</span>
        </button>
      </LayoutGroup>
    </nav>
  );
}

function DotBadge({ n }: { n: number }) {
  return (
    <span className="absolute -end-2.5 -top-1.5 grid min-w-[17px] place-items-center rounded-full border-2 border-[#1a3a48] bg-[#c9ab7e] px-1 text-[9.5px] font-bold leading-[13px] text-[#14202a]">
      {n > 9 ? "9+" : n}
    </span>
  );
}

function MoreSheet({
  path,
  open,
  onOpenChange,
  badges,
  admin,
}: {
  path: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  badges: Record<string, number>;
  admin: NavItem[];
}) {
  const { me } = usePerms();
  const { signOut } = useSession();
  const tiles = MEMBER_NAV.filter((n) => !n.primary);
  const close = () => onOpenChange(false);
  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <DrawerContent
        dir="rtl"
        className="max-h-[88dvh] rounded-t-[1.75rem] border-[var(--qp-line)] bg-[#f1f5f3] pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <DrawerTitle className="sr-only">المزيد</DrawerTitle>
        <div className="overflow-y-auto px-4 pt-2">
          <Link
            to="/portal/profile"
            onClick={close}
            className="qp-card flex items-center gap-3 p-3"
          >
            <Avatar name={me.fullName} src={me.avatar} size={48} ring="#a88d68" />
            <span className="min-w-0 flex-1">
              <b className="block truncate text-[15px]">{me.fullName}</b>
              <span className="block truncate text-xs text-muted-foreground">{me.position}</span>
            </span>
            <ChevronLeft className="size-5 text-muted-foreground" />
          </Link>
          <ul className="mt-4 grid grid-cols-3 gap-2.5">
            {tiles.map((n, i) => (
              <Tile
                key={n.to}
                item={n}
                active={isActive(path, n)}
                badge={badges[n.to]}
                index={i}
                open={open}
                onClick={close}
              />
            ))}
          </ul>
          {admin.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 px-1 text-xs font-semibold text-accent-strong">
                لوحة التحكم
              </h3>
              <ul className="grid grid-cols-3 gap-2.5">
                {admin.map((n, i) => (
                  <Tile
                    key={n.to}
                    item={n}
                    active={isActive(path, n)}
                    index={i + tiles.length}
                    open={open}
                    onClick={close}
                  />
                ))}
              </ul>
            </>
          )}
          <div className="qp-card mt-4 divide-y divide-[var(--qp-line)] overflow-hidden p-0">
            <a href="/" className="flex items-center gap-3 px-4 py-3.5 text-sm">
              <ExternalLink className="size-4 text-muted-foreground" /> الموقع الرئيسي
            </a>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-sm text-[var(--qp-danger)]"
            >
              <LogOut className="size-4" /> تسجيل الخروج
            </button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function Tile({
  item: n,
  active,
  badge,
  index,
  open,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  badge?: number | undefined;
  index: number;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 10, scale: 0.96 }}
      animate={open ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ delay: 0.04 + index * 0.02, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={n.to}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        className={cn(
          "qp-tap relative flex aspect-[1.08] flex-col items-center justify-center gap-2 rounded-2xl border p-1 text-center text-[12px] font-medium leading-4",
          active
            ? "border-transparent bg-primary text-primary-foreground"
            : "border-[var(--qp-line)] bg-white/60 text-foreground",
        )}
      >
        <span
          className={cn(
            "relative grid size-10 place-items-center rounded-xl",
            active ? "bg-white/15" : "bg-[var(--qp-teal-soft)] text-primary",
          )}
        >
          <n.icon className="size-5" aria-hidden />
          {!!badge && <DotBadge n={badge} />}
        </span>
        {n.label}
      </Link>
    </motion.li>
  );
}

/* ----------------------------- مهام خلفية ----------------------------- */

/** يعرض إشعارًا منبثقًا لكل إشعار جديد يصل أثناء التصفح */
function useNotificationToasts() {
  const { me } = usePerms();
  const { data } = useNotifications();
  const navigate = useNavigate();
  const seen = useRef<Set<string> | null>(null);
  const enabled = me.notificationPrefs.toasts;
  const ids = useMemo(() => (data ?? []).map((n) => n.id).join(","), [data]);
  useEffect(() => {
    if (!data) return;
    if (!seen.current) {
      seen.current = new Set(data.map((n) => n.id));
      return;
    }
    const fresh = data.filter((n) => !seen.current!.has(n.id) && !n.readAt);
    fresh.forEach((n) => seen.current!.add(n.id));
    if (!enabled) return;
    fresh.slice(0, 3).forEach((n) =>
      toast(n.title, {
        description: n.body,
        ...(n.link
          ? { action: { label: "فتح", onClick: () => void navigate({ href: n.link! }) } }
          : {}),
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
}

/** تذكيرات المواعيد ونشر الإعلانات المجدولة (مهمة مجدولة في الخادم لاحقًا) */
function useScheduledSync() {
  useEffect(() => {
    const run = () => void services.notifications.sync().catch(() => {});
    run();
    const t = setInterval(run, 60_000);
    return () => clearInterval(t);
  }, []);
}
