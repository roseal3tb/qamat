/* تسجيل الدخول · نسيت كلمة المرور · إعادة التعيين */
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { demoToolsEnabled } from "@/lib/portal/config";
import { ROLE_LABEL } from "@/lib/portal/constants";
import { errorMessage } from "@/lib/portal/errors";
import { services } from "@/lib/portal/services";
import { useSession } from "@/lib/portal/session";
import { forgotSchema, loginSchema, resetSchema, type LoginInput } from "@/lib/portal/validators";
import { cn } from "@/lib/utils";
import { Field, PButton, Skeleton } from "../ui/kit";
import { AuthCard } from "./AuthLayout";

function FormAlert({
  tone,
  children,
}: {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : ShieldCheck;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "mb-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[13px] leading-6",
        tone === "error" &&
          "border-[rgba(185,74,72,0.25)] bg-[var(--qp-danger-soft)] text-[var(--qp-danger)]",
        tone === "success" &&
          "border-[rgba(47,122,95,0.25)] bg-[var(--qp-success-soft)] text-[var(--qp-success)]",
        tone === "info" &&
          "border-[rgba(168,141,104,0.3)] bg-[var(--qp-gold-soft)] text-accent-strong",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function PasswordInput({
  id,
  invalid,
  autoComplete,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean | undefined }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        dir="ltr"
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        className="qp-input pe-3 ps-11 text-start"
        {...rest}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
        aria-pressed={show}
        className="absolute start-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-black/5 hover:text-foreground"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

/* ----------------------------- الدخول ----------------------------- */

export function LoginPage({ redirect }: { redirect?: string | undefined }) {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const ids = { email: useId(), password: useId(), remember: useId() };
  const [error, setError] = useState<string | null>(null);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });
  const { register, handleSubmit, formState, setValue, watch } = form;
  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await signIn(v);
      void navigate({
        href: redirect && redirect.startsWith("/portal") ? redirect : "/portal",
        replace: true,
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  });
  return (
    <>
      <AuthCard title="تسجيل الدخول" subtitle="أهلًا بعودتك. ادخل بحسابك في قامات للمتابعة.">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Field
            label="البريد الإلكتروني"
            htmlFor={ids.email}
            error={formState.errors.email?.message}
          >
            <input
              id={ids.email}
              type="email"
              dir="ltr"
              autoComplete="email"
              inputMode="email"
              placeholder="name@example.com"
              aria-invalid={!!formState.errors.email || undefined}
              className="qp-input text-start"
              {...register("email")}
            />
          </Field>
          <Field
            label={
              <span className="flex w-full items-center justify-between">
                كلمة المرور
                <Link
                  to="/portal/forgot-password"
                  className="text-xs font-normal text-accent-strong hover:underline"
                >
                  نسيت كلمة المرور؟
                </Link>
              </span>
            }
            htmlFor={ids.password}
            error={formState.errors.password?.message}
          >
            <PasswordInput
              id={ids.password}
              autoComplete="current-password"
              invalid={!!formState.errors.password}
              {...register("password")}
            />
          </Field>
          <label
            htmlFor={ids.remember}
            className="flex cursor-pointer items-center gap-2.5 text-[13px] text-muted-foreground"
          >
            <Checkbox
              id={ids.remember}
              checked={watch("remember")}
              onCheckedChange={(c) => setValue("remember", c === true)}
              className="border-[var(--qp-line-strong)] data-[state=checked]:border-primary data-[state=checked]:bg-primary"
            />
            تذكّرني على هذا الجهاز
          </label>
          <PButton
            type="submit"
            size="lg"
            loading={formState.isSubmitting}
            icon={LogIn}
            className="mt-1 w-full"
          >
            {formState.isSubmitting ? "جارٍ التحقق…" : "دخول"}
          </PButton>
        </form>
      </AuthCard>
      {demoToolsEnabled ? (
        <DemoAccounts
          onPick={(email, password) => {
            setValue("email", email, { shouldValidate: true });
            setValue("password", password, { shouldValidate: true });
          }}
        />
      ) : (
        <p className="mt-5 text-center text-xs leading-6 text-muted-foreground">
          البوابة في مرحلتها التجريبية، وتُفعّل حسابات الأعضاء عند ربطها بالخادم.
        </p>
      )}
    </>
  );
}

function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  const q = useQuery({
    queryKey: ["portal-demo-accounts"],
    queryFn: () => services.auth.demoAccounts(),
  });
  const PASSWORD = q.data?.[0]?.password ?? "…";
  return (
    <section className="qp-card mt-4 p-5" aria-label="حسابات العرض التجريبي">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[13px] font-semibold">حسابات العرض التجريبي</h3>
          <p className="mt-0.5 text-[11.5px] leading-5 text-muted-foreground">
            لكل الأدوار كلمة المرور{" "}
            <code
              dir="ltr"
              className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-foreground"
            >
              {PASSWORD}
            </code>{" "}
            · الصلاحيات محاكاة في الواجهة فقط
          </p>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {q.isPending &&
          Array.from({ length: 6 }).map((_, i) => (
            <li key={i}>
              <Skeleton className="h-14" />
            </li>
          ))}
        {(q.data ?? []).map((a) => (
          <li key={a.email}>
            <button
              type="button"
              onClick={() => onPick(a.email, a.password)}
              className="qp-tap w-full rounded-2xl border border-[var(--qp-line)] bg-white/55 px-3 py-2.5 text-start transition-colors hover:border-accent hover:bg-white"
            >
              <b className="block text-[12.5px]">{ROLE_LABEL[a.role]}</b>
              <span
                className="block truncate text-[11px] text-muted-foreground"
                dir="ltr"
                style={{ textAlign: "right" }}
              >
                {a.email}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ----------------------------- نسيت كلمة المرور ----------------------------- */

export function ForgotPasswordPage() {
  const id = useId();
  const [sent, setSent] = useState<{ email: string; link: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<{ email: string }>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });
  const onSubmit = form.handleSubmit(async ({ email }) => {
    setError(null);
    try {
      const r = await services.auth.requestPasswordReset(email);
      setSent({ email, link: r.devLink });
    } catch (e) {
      setError(errorMessage(e));
    }
  });
  if (sent)
    return (
      <AuthCard
        title="تحقق من بريدك"
        subtitle={`إن كان ${sent.email} مسجلًا لدينا، سيصلك رابط لإعادة تعيين كلمة المرور خلال دقائق. الرابط صالح لمدة ساعة.`}
      >
        {demoToolsEnabled && sent.link && (
          <FormAlert tone="info">
            وضع العرض التجريبي: لا يوجد بريد فعلي، وهذا هو الرابط الذي كان سيُرسل:
            <Link
              to={sent.link as "/portal/reset-password"}
              className="mt-1 block font-semibold underline"
            >
              فتح رابط إعادة التعيين
            </Link>
          </FormAlert>
        )}
        <div className="flex flex-col gap-2">
          <PButton variant="secondary" onClick={() => setSent(null)}>
            إرسال إلى بريد آخر
          </PButton>
          <Link
            to="/portal/login"
            className="py-2 text-center text-[13px] text-accent-strong hover:underline"
          >
            العودة لتسجيل الدخول
          </Link>
        </div>
      </AuthCard>
    );
  return (
    <AuthCard
      title="نسيت كلمة المرور؟"
      subtitle="أدخل بريدك المسجل في قامات وسنرسل لك رابطًا لتعيين كلمة مرور جديدة."
    >
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="البريد الإلكتروني" htmlFor={id} error={form.formState.errors.email?.message}>
          <input
            id={id}
            type="email"
            dir="ltr"
            autoComplete="email"
            className="qp-input text-start"
            aria-invalid={!!form.formState.errors.email || undefined}
            {...form.register("email")}
          />
        </Field>
        <PButton
          type="submit"
          size="lg"
          icon={Mail}
          loading={form.formState.isSubmitting}
          className="w-full"
        >
          إرسال رابط إعادة التعيين
        </PButton>
        <Link
          to="/portal/login"
          className="inline-flex items-center justify-center gap-1.5 py-1 text-[13px] text-muted-foreground hover:text-primary"
        >
          تذكرتها؟ العودة لتسجيل الدخول <ArrowLeft className="size-3.5" />
        </Link>
      </form>
    </AuthCard>
  );
}

/* ----------------------------- إعادة التعيين ----------------------------- */

export function ResetPasswordPage({ token }: { token: string | undefined }) {
  const ids = { a: useId(), b: useId() };
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const check = useQuery({
    queryKey: ["portal-reset", token],
    queryFn: () => services.auth.verifyResetToken(token ?? ""),
    enabled: !!token,
    retry: false,
  });
  const form = useForm<{ password: string; confirm: string }>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirm: "" },
  });
  const onSubmit = form.handleSubmit(async ({ password }) => {
    setError(null);
    try {
      await services.auth.resetPassword(token ?? "", password);
      setDone(true);
    } catch (e) {
      setError(errorMessage(e));
    }
  });
  if (!token || (check.data && !check.data.valid))
    return (
      <AuthCard
        title="الرابط غير صالح"
        subtitle="انتهت صلاحية رابط إعادة التعيين أو استُخدم من قبل. اطلب رابطًا جديدًا."
      >
        <Link to="/portal/forgot-password">
          <PButton className="w-full" size="lg">
            طلب رابط جديد
          </PButton>
        </Link>
      </AuthCard>
    );
  if (check.isPending) return <Skeleton className="h-80" />;
  if (done)
    return (
      <AuthCard
        title="تم تعيين كلمة المرور"
        subtitle="يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة."
      >
        <FormAlert tone="success">حُفظت كلمة المرور الجديدة بنجاح.</FormAlert>
        <PButton
          size="lg"
          className="w-full"
          icon={LogIn}
          onClick={() => void navigate({ to: "/portal/login" })}
        >
          تسجيل الدخول
        </PButton>
      </AuthCard>
    );
  return (
    <AuthCard
      title="تعيين كلمة مرور جديدة"
      subtitle={check.data?.email ? <span dir="ltr">{check.data.email}</span> : undefined}
    >
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field
          label="كلمة المرور الجديدة"
          htmlFor={ids.a}
          error={form.formState.errors.password?.message}
          hint="8 أحرف على الأقل، وتحتوي حرفًا ورقمًا"
        >
          <PasswordInput
            id={ids.a}
            autoComplete="new-password"
            invalid={!!form.formState.errors.password}
            {...form.register("password")}
          />
        </Field>
        <Field
          label="تأكيد كلمة المرور"
          htmlFor={ids.b}
          error={form.formState.errors.confirm?.message}
        >
          <PasswordInput
            id={ids.b}
            autoComplete="new-password"
            invalid={!!form.formState.errors.confirm}
            {...form.register("confirm")}
          />
        </Field>
        <PButton
          type="submit"
          size="lg"
          icon={KeyRound}
          loading={form.formState.isSubmitting}
          className="w-full"
        >
          حفظ كلمة المرور
        </PButton>
      </form>
    </AuthCard>
  );
}
