/* الإعدادات — الحساب، الأمان، الإشعارات، الخصوصية، المظهر، الجلسة */
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell,
  Eye,
  KeyRound,
  LogOut,
  Monitor,
  Palette,
  Save,
  ServerCog,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Switch } from "@/components/ui/switch";
import {
  MEMBERSHIP_LABEL,
  NOTIFICATION_LABEL,
  NOTIFICATION_TYPES,
  ROLE_LABEL,
} from "@/lib/portal/constants";
import { dateTime, fullDate } from "@/lib/portal/dates";
import { errorMessage } from "@/lib/portal/errors";
import { useAction, useDirectory } from "@/lib/portal/queries";
import { services } from "@/lib/portal/services";
import { useSession, useMe } from "@/lib/portal/session";
import type { AppearancePrefs, NotificationPrefs, PrivacyPrefs } from "@/lib/portal/types";
import { changePasswordSchema } from "@/lib/portal/validators";
import { cn } from "@/lib/utils";
import { PasswordInput } from "../auth/AuthPages";
import { EditProfileDialog } from "../profile/EditProfileDialog";
import { ConfirmDialog } from "../ui/dialog";
import { Chip, Field, PButton, PageHeader, Panel } from "../ui/kit";

export type SettingsTab =
  "account" | "security" | "notifications" | "privacy" | "appearance" | "session";

const TABS: { value: SettingsTab; label: string; icon: typeof Bell }[] = [
  { value: "account", label: "الحساب", icon: UserRound },
  { value: "security", label: "كلمة المرور", icon: KeyRound },
  { value: "notifications", label: "الإشعارات", icon: Bell },
  { value: "privacy", label: "الخصوصية", icon: Eye },
  { value: "appearance", label: "المظهر", icon: Palette },
  { value: "session", label: "الجلسة", icon: Monitor },
];

export function SettingsPage({ tab }: { tab: SettingsTab }) {
  const navigate = useNavigate();
  return (
    <div>
      <PageHeader title="الإعدادات" subtitle="تحكّم في حسابك وتنبيهاتك وما يراه الآخرون منك." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="أقسام الإعدادات" className="qp-scroll-x -mx-4 px-4 lg:mx-0 lg:px-0">
          <ul className="flex gap-1.5 lg:flex-col">
            {TABS.map((t) => (
              <li key={t.value}>
                <button
                  type="button"
                  onClick={() =>
                    void navigate({
                      to: "/portal/settings",
                      search: { tab: t.value },
                      replace: true,
                    })
                  }
                  aria-current={tab === t.value ? "page" : undefined}
                  className={cn(
                    "qp-tap flex w-full items-center gap-2.5 rounded-2xl px-4 py-2.5 text-[13.5px] whitespace-nowrap transition-colors",
                    tab === t.value
                      ? "bg-primary text-primary-foreground shadow-[0_6px_18px_rgba(25,71,76,0.18)]"
                      : "text-muted-foreground hover:bg-white/60 hover:text-foreground",
                  )}
                >
                  <t.icon className="size-4" aria-hidden />
                  {t.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0">
          {tab === "account" && <Account />}
          {tab === "security" && <Security />}
          {tab === "notifications" && <Notifications />}
          {tab === "privacy" && <Privacy />}
          {tab === "appearance" && <Appearance />}
          {tab === "session" && <SessionInfo />}
        </div>
      </div>
    </div>
  );
}

function Account() {
  const me = useMe();
  const { dir } = useDirectory();
  const [edit, setEdit] = useState(false);
  const rows: [string, string][] = [
    ["الاسم", me.fullName],
    ["البريد الإلكتروني", me.email],
    ["الدور", ROLE_LABEL[me.role]],
    ["المنصب", me.position],
    ["الإدارة", dir?.department(me.departmentId)?.name ?? "قيادة المبادرة"],
    ["اللجنة", dir?.committee(me.committeeId)?.name ?? "—"],
    ["حالة العضوية", MEMBERSHIP_LABEL[me.status]],
    ["عضو منذ", fullDate(me.joinedAt)],
  ];
  return (
    <Panel
      title="معلومات الحساب"
      action={
        <PButton size="sm" variant="secondary" onClick={() => setEdit(true)}>
          تعديل الملف الشخصي
        </PButton>
      }
    >
      <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="border-b border-[var(--qp-line)] pb-3">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd
              className="mt-1 text-[14px] font-medium"
              dir={k === "البريد الإلكتروني" ? "ltr" : undefined}
              style={k === "البريد الإلكتروني" ? { textAlign: "right" } : undefined}
            >
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs leading-6 text-muted-foreground">
        البريد والدور والإدارة تُحدّث من قِبل قادة الإدارة أو قيادة المبادرة.
      </p>
      <EditProfileDialog me={me} open={edit} onOpenChange={setEdit} />
    </Panel>
  );
}

function Security() {
  const ids = { a: useId(), b: useId(), c: useId() };
  const [error, setError] = useState<string | null>(null);
  const form = useForm<{ current: string; password: string; confirm: string }>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: "", password: "", confirm: "" },
  });
  const change = useAction(
    (v: { current: string; password: string }) =>
      services.auth.changePassword(v.current, v.password),
    {
      success: "تم تغيير كلمة المرور",
      silentError: true,
    },
  );
  const onSubmit = form.handleSubmit((v) => {
    setError(null);
    change.mutate(v, { onSuccess: () => form.reset(), onError: (e) => setError(errorMessage(e)) });
  });
  const err = form.formState.errors;
  return (
    <Panel
      title="تغيير كلمة المرور"
      icon={ShieldCheck}
      description="في الوضع التجريبي تُحفظ بصمة مشفّرة للكلمة الجديدة فقط داخل متصفحك — وليس نصها."
    >
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl bg-[var(--qp-danger-soft)] px-4 py-3 text-[13px] text-[var(--qp-danger)]"
        >
          {error}
        </p>
      )}
      <form onSubmit={onSubmit} noValidate className="flex max-w-md flex-col gap-4">
        <Field label="كلمة المرور الحالية" htmlFor={ids.a} error={err.current?.message}>
          <PasswordInput
            id={ids.a}
            autoComplete="current-password"
            invalid={!!err.current}
            {...form.register("current")}
          />
        </Field>
        <Field
          label="كلمة المرور الجديدة"
          htmlFor={ids.b}
          error={err.password?.message}
          hint="8 أحرف على الأقل، وتحتوي حرفًا ورقمًا"
        >
          <PasswordInput
            id={ids.b}
            autoComplete="new-password"
            invalid={!!err.password}
            {...form.register("password")}
          />
        </Field>
        <Field label="تأكيد كلمة المرور" htmlFor={ids.c} error={err.confirm?.message}>
          <PasswordInput
            id={ids.c}
            autoComplete="new-password"
            invalid={!!err.confirm}
            {...form.register("confirm")}
          />
        </Field>
        <PButton type="submit" icon={KeyRound} loading={change.isPending} className="w-fit">
          تحديث كلمة المرور
        </PButton>
      </form>
    </Panel>
  );
}

function usePrefsSave() {
  return useAction(
    (patch: Parameters<typeof services.members.updatePreferences>[0]) =>
      services.members.updatePreferences(patch),
    { success: "حُفظت التفضيلات" },
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
  badge,
}: {
  label: string;
  hint?: string | undefined;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean | undefined;
  badge?: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[var(--qp-line)] py-3.5 last:border-0">
      <label
        htmlFor={id}
        className={cn("min-w-0 cursor-pointer", disabled && "cursor-not-allowed opacity-60")}
      >
        <span className="flex items-center gap-2 text-[13.5px] font-medium">
          {label}
          {badge}
        </span>
        {hint && (
          <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{hint}</span>
        )}
      </label>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        dir="ltr"
        className="data-[state=checked]:bg-primary"
      />
    </div>
  );
}

function Notifications() {
  const me = useMe();
  const [prefs, setPrefs] = useState<NotificationPrefs>(me.notificationPrefs);
  useEffect(() => setPrefs(me.notificationPrefs), [me.notificationPrefs]);
  const save = usePrefsSave();
  const dirty = JSON.stringify(prefs) !== JSON.stringify(me.notificationPrefs);
  return (
    <div className="flex flex-col gap-5">
      <Panel title="إشعارات البوابة" description="اختر ما يصلك داخل البوابة">
        {NOTIFICATION_TYPES.map((t) => (
          <Toggle
            key={t}
            label={NOTIFICATION_LABEL[t]}
            checked={prefs.inApp[t]}
            onChange={(v) => setPrefs({ ...prefs, inApp: { ...prefs.inApp, [t]: v } })}
          />
        ))}
        <Toggle
          label="إشعارات منبثقة أثناء التصفح"
          hint="تظهر للإشعارات الجديدة أثناء استخدامك للبوابة"
          checked={prefs.toasts}
          onChange={(v) => setPrefs({ ...prefs, toasts: v })}
        />
      </Panel>
      <Panel
        title="قنوات خارجية"
        icon={ServerCog}
        description="تُفعّل عند ربط البوابة بالخادم وخدمة البريد. يُحفظ اختيارك الآن ويُطبّق لاحقًا."
      >
        <Toggle
          label="البريد الإلكتروني"
          checked={prefs.email}
          onChange={(v) => setPrefs({ ...prefs, email: v })}
          badge={<Chip tone="muted">يتطلب الخادم</Chip>}
        />
        <Toggle
          label="الإشعارات الفورية (Push)"
          checked={prefs.push}
          onChange={(v) => setPrefs({ ...prefs, push: v })}
          badge={<Chip tone="muted">يتطلب الخادم</Chip>}
        />
      </Panel>
      <SaveBar
        dirty={dirty}
        loading={save.isPending}
        onReset={() => setPrefs(me.notificationPrefs)}
        onSave={() => save.mutate({ notificationPrefs: prefs })}
      />
    </div>
  );
}

function Privacy() {
  const me = useMe();
  const [p, setP] = useState<PrivacyPrefs>(me.privacy);
  useEffect(() => setP(me.privacy), [me.privacy]);
  const save = usePrefsSave();
  const dirty = JSON.stringify(p) !== JSON.stringify(me.privacy);
  const options: { value: PrivacyPrefs["visibility"]; label: string; hint: string }[] = [
    {
      value: "members",
      label: "كل أعضاء قامات",
      hint: "النبذة والمهارات والروابط ظاهرة في المجتمع",
    },
    { value: "department", label: "أعضاء إدارتي", hint: "يرى الآخرون الاسم والمنصب فقط" },
    { value: "leaders", label: "القادة فقط", hint: "يرى ملفك الكامل القادة فقط" },
  ];
  return (
    <div className="flex flex-col gap-5">
      <Panel title="من يرى ملفي الكامل؟" icon={Eye}>
        <div
          role="radiogroup"
          aria-label="ظهور الملف"
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          {options.map((o) => (
            <label
              key={o.value}
              className={cn(
                "qp-tap flex cursor-pointer flex-col gap-1 rounded-2xl border p-3.5 transition-colors",
                p.visibility === o.value
                  ? "border-primary bg-[var(--qp-teal-soft)]"
                  : "border-[var(--qp-line)] bg-white/50 hover:bg-white/80",
              )}
            >
              <input
                type="radio"
                name="visibility"
                className="sr-only"
                checked={p.visibility === o.value}
                onChange={() => setP({ ...p, visibility: o.value })}
              />
              <b className="text-[13.5px]">{o.label}</b>
              <span className="text-xs leading-5 text-muted-foreground">{o.hint}</span>
            </label>
          ))}
        </div>
      </Panel>
      <Panel title="تفاصيل إضافية">
        <Toggle
          label="إظهار بريدي للأعضاء"
          checked={p.showEmail}
          onChange={(v) => setP({ ...p, showEmail: v })}
        />
        <Toggle
          label="إظهار نقاطي وساعاتي"
          hint="عند الإيقاف يبقى ترتيبك ظاهرًا وتُخفى أرقامك عن الأعضاء (القادة المعنيون يرونها)"
          checked={p.showStats}
          onChange={(v) => setP({ ...p, showStats: v })}
        />
      </Panel>
      <SaveBar
        dirty={dirty}
        loading={save.isPending}
        onReset={() => setP(me.privacy)}
        onSave={() => save.mutate({ privacy: p })}
      />
    </div>
  );
}

function Appearance() {
  const me = useMe();
  const [a, setA] = useState<AppearancePrefs>(me.appearance);
  useEffect(() => setA(me.appearance), [me.appearance]);
  const save = usePrefsSave();
  const dirty = JSON.stringify(a) !== JSON.stringify(me.appearance);
  return (
    <div className="flex flex-col gap-5">
      <Panel title="المظهر" icon={Palette} description="البوابة تتبع هوية موقع قامات الفاتحة.">
        <Toggle
          label="تقليل الحركة"
          hint="يوقف الحركات الانتقالية (يُطبّق تلقائيًا إن كان مفعّلًا في نظام جهازك)"
          checked={a.reduceMotion}
          onChange={(v) => setA({ ...a, reduceMotion: v })}
        />
        <Toggle
          label="عرض مضغوط"
          hint="مسافات أصغر لعرض محتوى أكثر"
          checked={a.density === "compact"}
          onChange={(v) => setA({ ...a, density: v ? "compact" : "comfortable" })}
        />
        <Toggle
          label="طي الشريط الجانبي افتراضيًا"
          hint="على الشاشات الكبيرة"
          checked={a.sidebarCollapsed}
          onChange={(v) => setA({ ...a, sidebarCollapsed: v })}
        />
      </Panel>
      <SaveBar
        dirty={dirty}
        loading={save.isPending}
        onReset={() => setA(me.appearance)}
        onSave={() => save.mutate({ appearance: a })}
      />
    </div>
  );
}

function SessionInfo() {
  const { session, signOut } = useSession();
  const [confirm, setConfirm] = useState(false);
  if (!session) return null;
  return (
    <Panel title="الجلسة الحالية" icon={Monitor}>
      <dl className="grid grid-cols-1 gap-4 text-[13.5px] sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">الجهاز</dt>
          <dd className="mt-1 font-medium">{session.device}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">تذكّرني</dt>
          <dd className="mt-1 font-medium">
            {session.remember ? "مفعّل (30 يومًا)" : "غير مفعّل (12 ساعة أو حتى إغلاق المتصفح)"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">بداية الجلسة</dt>
          <dd className="mt-1 font-medium">{dateTime(session.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">تنتهي في</dt>
          <dd className="mt-1 font-medium">{dateTime(session.expiresAt)}</dd>
        </div>
      </dl>
      <p className="qp-well mt-5 p-3.5 text-xs leading-6 text-muted-foreground">
        الجلسة هنا محاكاة داخل المتصفح. عند ربط الخادم تُدار الجلسات بملفات تعريف ارتباط آمنة
        (httpOnly) مع إمكانية إنهاء الجلسات على الأجهزة الأخرى.
      </p>
      <PButton variant="danger" icon={LogOut} className="mt-5" onClick={() => setConfirm(true)}>
        تسجيل الخروج
      </PButton>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="تسجيل الخروج؟"
        confirmLabel="خروج"
        tone="danger"
        onConfirm={() => void signOut()}
      />
    </Panel>
  );
}

function SaveBar({
  dirty,
  loading,
  onReset,
  onSave,
}: {
  dirty: boolean;
  loading: boolean;
  onReset: () => void;
  onSave: () => void;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 flex items-center justify-end gap-2 rounded-2xl border border-[var(--qp-line)] bg-[#f4f7f5]/95 p-3 backdrop-blur transition-opacity lg:bottom-4",
        dirty ? "opacity-100" : "pointer-events-none opacity-0",
      )}
      aria-hidden={!dirty}
    >
      <span className="me-auto text-xs text-muted-foreground">لديك تغييرات غير محفوظة</span>
      <PButton variant="secondary" size="sm" onClick={onReset} tabIndex={dirty ? 0 : -1}>
        تراجع
      </PButton>
      <PButton size="sm" icon={Save} loading={loading} onClick={onSave} tabIndex={dirty ? 0 : -1}>
        حفظ
      </PButton>
    </div>
  );
}
