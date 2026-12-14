/* =========================================================================
   مكونات البوابة الأساسية — مبنية على هوية قامات (src/styles.css + portal.css)
   ========================================================================= */
import { Link } from "@tanstack/react-router";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Loader2,
  RefreshCw,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  MEMBERSHIP_LABEL,
  MEMBERSHIP_TONE,
  PRIORITY_LABEL,
  PRIORITY_TONE,
  STATUS_LABEL,
  STATUS_TONE,
  type Tone,
} from "@/lib/portal/constants";
import type { EffectiveStatus, MembershipStatus, Priority, RankLevel } from "@/lib/portal/types";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;
const nf = new Intl.NumberFormat("en-US");
export const fmt = (n: number) => nf.format(n);

/* ----------------------------- الأزرار ----------------------------- */

type Variant = "primary" | "secondary" | "ghost" | "gold" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon" | "icon-sm";

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-[0_6px_18px_rgba(25,71,76,0.18)] hover:brightness-110 disabled:hover:brightness-100",
  secondary: "bg-white/70 text-foreground border border-[var(--qp-line-strong)] hover:bg-white",
  outline: "border border-[var(--qp-line-strong)] text-foreground hover:bg-white/60",
  ghost: "text-muted-foreground hover:bg-[var(--qp-teal-soft)] hover:text-primary",
  gold: "bg-accent text-accent-foreground hover:brightness-105 shadow-[0_6px_18px_rgba(168,141,104,0.25)]",
  danger: "bg-[var(--qp-danger)] text-white hover:brightness-110",
};
const SIZE: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px] gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-12 px-7 text-[15px] gap-2",
  icon: "size-11 justify-center",
  "icon-sm": "size-9 justify-center",
};

export interface PButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant | undefined;
  size?: Size | undefined;
  loading?: boolean | undefined;
  icon?: LucideIcon | undefined;
}

export const PButton = forwardRef<HTMLButtonElement, PButtonProps>(function PButton(
  {
    variant = "primary",
    size = "md",
    loading,
    icon: Icon,
    className,
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "qp-tap inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-55",
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : Icon ? (
        <Icon className="size-4" aria-hidden />
      ) : null}
      {children}
    </button>
  );
});

/* ----------------------------- العناوين والأسطح ----------------------------- */

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  back,
}: {
  title: ReactNode;
  subtitle?: ReactNode | undefined;
  eyebrow?: string | undefined;
  actions?: ReactNode | undefined;
  back?: { to: string; label: string } | undefined;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && (
          <Link
            to={back.to}
            className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-primary"
          >
            <ChevronRight className="size-4" aria-hidden />
            {back.label}
          </Link>
        )}
        {eyebrow && (
          <span className="label-q mb-2">
            <span className="inline-block h-px w-7 bg-accent" />
            {eyebrow}
          </span>
        )}
        <h1 className="text-[clamp(1.45rem,3vw,1.95rem)] font-semibold leading-[1.35] text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-sm leading-7 text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({
  className,
  children,
  hover,
  as = "section",
  ...rest
}: ComponentProps<"div"> & {
  hover?: boolean | undefined;
  as?: "section" | "div" | "article" | "aside";
}) {
  const As = as as "div";
  return (
    <As className={cn("qp-card qp-density-pad", hover && "qp-card-hover", className)} {...rest}>
      {children}
    </As>
  );
}

export function Panel({
  title,
  icon: Icon,
  action,
  children,
  className,
  bodyClassName,
  description,
}: {
  title?: ReactNode | undefined;
  icon?: LucideIcon | undefined;
  action?: ReactNode | undefined;
  children: ReactNode;
  className?: string | undefined;
  bodyClassName?: string | undefined;
  description?: ReactNode | undefined;
}) {
  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
                {Icon && <Icon className="size-[18px] text-accent-strong" aria-hidden />}
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 text-xs leading-6 text-muted-foreground">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </Card>
  );
}

/* ----------------------------- الشارات ----------------------------- */

const TONE: Record<Tone, string> = {
  teal: "bg-[var(--qp-teal-soft)] text-primary border-[rgba(25,71,76,0.14)]",
  gold: "bg-[var(--qp-gold-soft)] text-accent-strong border-[rgba(168,141,104,0.28)]",
  navy: "bg-[rgba(27,38,74,0.08)] text-[var(--qp-navy)] border-[rgba(27,38,74,0.16)]",
  muted: "bg-[rgba(20,48,46,0.05)] text-muted-foreground border-[var(--qp-line)]",
  danger: "bg-[var(--qp-danger-soft)] text-[var(--qp-danger)] border-[rgba(185,74,72,0.2)]",
  success: "bg-[var(--qp-success-soft)] text-[var(--qp-success)] border-[rgba(47,122,95,0.2)]",
  info: "bg-[var(--qp-info-soft)] text-[var(--qp-info)] border-[rgba(63,106,138,0.18)]",
};

export function Chip({
  tone = "muted",
  children,
  className,
  dot,
  icon: Icon,
}: {
  tone?: Tone | undefined;
  children: ReactNode;
  className?: string | undefined;
  dot?: boolean | undefined;
  icon?: LucideIcon | undefined;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[11.5px] font-medium leading-5 whitespace-nowrap",
        TONE[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />}
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      <span className="truncate">{children}</span>
    </span>
  );
}

export const StatusBadge = ({
  status,
  className,
}: {
  status: EffectiveStatus;
  className?: string | undefined;
}) => (
  <Chip tone={STATUS_TONE[status]} dot className={className}>
    {STATUS_LABEL[status]}
  </Chip>
);

export const PriorityBadge = ({ priority }: { priority: Priority }) => (
  <Chip tone={PRIORITY_TONE[priority]}>{`أولوية ${PRIORITY_LABEL[priority]}`}</Chip>
);

export const MembershipBadge = ({ status }: { status: MembershipStatus }) => (
  <Chip tone={MEMBERSHIP_TONE[status]} dot>
    {MEMBERSHIP_LABEL[status]}
  </Chip>
);

/** شارة «تجريبي» — كل بيانات العرض التجريبي تحملها بوضوح */
export const DemoBadge = ({
  className,
  label = "تجريبي",
}: {
  className?: string | undefined;
  label?: string | undefined;
}) => (
  <Chip tone="gold" icon={FlaskConical} className={className}>
    {label}
  </Chip>
);

export function LevelBadge({
  level,
  className,
  size = "md",
}: {
  level: RankLevel;
  className?: string | undefined;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        className,
      )}
      style={{
        color: level.color,
        borderColor: `color-mix(in srgb, ${level.color} 30%, transparent)`,
        background: `color-mix(in srgb, ${level.color} 9%, transparent)`,
      }}
    >
      <LevelGem color={level.color} className={size === "sm" ? "size-2.5" : "size-3"} />
      {level.name}
    </span>
  );
}

export function LevelGem({ color, className }: { color: string; className?: string | undefined }) {
  return (
    <svg viewBox="0 0 12 12" className={cn("shrink-0", className)} aria-hidden>
      <path d="M6 0.6 11.4 6 6 11.4 0.6 6Z" fill={color} />
      <path d="M6 0.6 11.4 6H0.6Z" fill="#fff" opacity="0.28" />
    </svg>
  );
}

/* ----------------------------- الصورة الشخصية ----------------------------- */

const AVATAR_TINTS = ["#19474c", "#1b264a", "#8a7150", "#5e8c80", "#4a5f8c", "#2f6b70"];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "";
  // «ال» في بداية اسم العائلة لا تمثّله — نأخذ الحرف الذي بعدها
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? "").replace(/^ال(?=..)/, "") : "";
  return ((first[0] ?? "") + (last[0] ?? "")).trim();
}

export function Avatar({
  name,
  src,
  size = 40,
  ring,
  className,
}: {
  name: string;
  src?: string | null | undefined;
  size?: number | undefined;
  ring?: string | undefined;
  className?: string | undefined;
}) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const tint = AVATAR_TINTS[h % AVATAR_TINTS.length]!;
  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold select-none",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, size * 0.36),
        color: tint,
        background: `color-mix(in srgb, ${tint} 11%, #f7f4ed)`,
        boxShadow: ring
          ? `0 0 0 2px #eef3f1, 0 0 0 ${size > 60 ? 4 : 3.5}px ${ring}`
          : `inset 0 0 0 1px color-mix(in srgb, ${tint} 22%, transparent)`,
      }}
      aria-hidden
    >
      {src ? (
        <img src={src} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/* ----------------------------- الأرقام والمؤشرات ----------------------------- */

export function CountUp({
  value,
  decimals = 0,
  className,
}: {
  value: number;
  decimals?: number | undefined;
  className?: string | undefined;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const prev = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    const f = (v: number) => (decimals ? v.toFixed(decimals) : fmt(Math.round(v)));
    if (reduce) {
      el.textContent = f(value);
      prev.current = value;
      return;
    }
    const controls = animate(prev.current, value, {
      duration: 0.9,
      ease: EASE,
      onUpdate: (v) => (el.textContent = f(v)),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, inView, reduce, decimals]);
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {decimals ? value.toFixed(decimals) : fmt(value)}
    </span>
  );
}

export function Meter({
  value,
  className,
  label,
}: {
  value: number;
  className?: string | undefined;
  label?: string | undefined;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("qp-meter", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={label}
    >
      <span style={{ width: `${v}%` }} />
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "teal",
  suffix,
  decimals,
  to,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  hint?: ReactNode | undefined;
  tone?: "teal" | "gold" | "navy" | "danger" | undefined;
  suffix?: string | undefined;
  decimals?: number | undefined;
  to?: string | undefined;
}) {
  const color = {
    teal: "var(--qp-teal)",
    gold: "var(--qp-gold-strong)",
    navy: "var(--qp-navy)",
    danger: "var(--qp-danger)",
  }[tone];
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12.5px] leading-5 text-muted-foreground">{label}</span>
        <span
          className="grid size-9 shrink-0 place-items-center rounded-xl"
          style={{ color, background: `color-mix(in srgb, ${color} 10%, transparent)` }}
        >
          <Icon className="size-[18px]" aria-hidden />
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <CountUp
          value={value}
          decimals={decimals}
          className="text-[1.75rem] font-semibold leading-none text-foreground"
        />
        {suffix && <span className="text-xs text-muted-foreground">{suffix}</span>}
      </div>
      {hint && <div className="mt-2 text-[11.5px] leading-5 text-muted-foreground">{hint}</div>}
    </>
  );
  const cls = "qp-card qp-card-hover qp-density-pad block p-4 sm:p-5";
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ----------------------------- الحالات ----------------------------- */

export function Skeleton({ className }: { className?: string | undefined }) {
  return <div className={cn("qp-skeleton", className)} aria-hidden />;
}

export function PageSkeleton({ rows = 3 }: { rows?: number | undefined }) {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="جارٍ التحميل">
      <Skeleton className="h-9 w-56" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-40" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode | undefined;
  action?: ReactNode | undefined;
  className?: string | undefined;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-12 text-center",
        className,
      )}
    >
      <span className="grid size-14 place-items-center rounded-full border border-[rgba(168,141,104,0.35)] bg-[var(--qp-gold-soft)] text-accent-strong">
        <Icon className="size-6" strokeWidth={1.6} aria-hidden />
      </span>
      <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="max-w-sm text-sm leading-7 text-muted-foreground">{description}</p>
      )}
      {action}
    </div>
  );
}

export function ErrorState({
  onRetry,
  message,
}: {
  onRetry?: (() => void) | undefined;
  message?: string | undefined;
}) {
  return (
    <Card className="p-2">
      <EmptyState
        icon={AlertTriangle}
        title="تعذّر تحميل البيانات"
        description={message ?? "حدث خطأ أثناء جلب البيانات. تحقق من الاتصال ثم أعد المحاولة."}
        action={
          onRetry && (
            <PButton variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
              إعادة المحاولة
            </PButton>
          )
        }
      />
    </Card>
  );
}

/* ----------------------------- الحقول ----------------------------- */

export function Field({
  label,
  error,
  hint,
  children,
  required,
  className,
  htmlFor,
}: {
  label: ReactNode;
  error?: string | undefined;
  hint?: ReactNode | undefined;
  children: ReactNode;
  required?: boolean | undefined;
  className?: string | undefined;
  htmlFor?: string | undefined;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-foreground">
        {label}
        {required && (
          <span className="ms-0.5 text-[var(--qp-danger)]" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-[var(--qp-danger)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-5 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "ابحث",
  className,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string | undefined;
  className?: string | undefined;
  label?: string | undefined;
}) {
  const id = useId();
  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label ?? placeholder}
      </label>
      <Search
        className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="qp-input ps-10 pe-9"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="مسح البحث"
          className="absolute end-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-black/5"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function Select({
  value,
  onChange,
  options,
  label,
  className,
  id,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
  className?: string | undefined;
  id?: string | undefined;
  disabled?: boolean | undefined;
}) {
  return (
    <select
      id={id}
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={cn("qp-input", className)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  id,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: LucideIcon | undefined; count?: number | undefined }[];
  label: string;
  className?: string | undefined;
  id: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "qp-scroll-x inline-flex max-w-full gap-1 rounded-full border border-[var(--qp-line)] bg-white/55 p-1",
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "qp-tap relative inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors",
              active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-full bg-primary shadow-[0_4px_14px_rgba(25,71,76,0.22)]"
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">
              {o.icon && <o.icon className="size-4" aria-hidden />}
              {o.label}
              {o.count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[11px] leading-[18px]",
                    active ? "bg-white/20" : "bg-black/5",
                  )}
                >
                  {fmt(o.count)}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Pagination({
  page,
  pages,
  onChange,
  total,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
  total?: number | undefined;
}) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1,
  );
  return (
    <nav
      aria-label="التنقل بين الصفحات"
      className="mt-5 flex flex-wrap items-center justify-between gap-3"
    >
      {total !== undefined && (
        <span className="text-xs text-muted-foreground">{fmt(total)} نتيجة</span>
      )}
      <div className="flex items-center gap-1">
        <PButton
          variant="ghost"
          size="icon-sm"
          aria-label="الصفحة السابقة"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronRight className="size-4" />
        </PButton>
        {nums.map((n, i) => (
          <span key={n} className="flex items-center">
            {i > 0 && nums[i - 1]! < n - 1 && <span className="px-1 text-muted-foreground">…</span>}
            <button
              type="button"
              onClick={() => onChange(n)}
              aria-current={n === page ? "page" : undefined}
              className={cn(
                "qp-tap grid size-9 place-items-center rounded-full text-[13px] tabular-nums transition-colors",
                n === page
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-[var(--qp-teal-soft)]",
              )}
            >
              {n}
            </button>
          </span>
        ))}
        <PButton
          variant="ghost"
          size="icon-sm"
          aria-label="الصفحة التالية"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronLeft className="size-4" />
        </PButton>
      </div>
    </nav>
  );
}

export function usePaged<T>(items: T[], size: number, resetKey: unknown) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [resetKey]);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, pages);
  return {
    page: current,
    pages,
    setPage,
    slice: items.slice((current - 1) * size, current * size),
  };
}

/* ----------------------------- الحركة ----------------------------- */

export function Rise({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number | undefined;
  className?: string | undefined;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export const listVariants = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
export const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
};

/** شعار قامات بلون السياق (قناع من public/logo.png) */
export function QamatMark({
  className,
  gold,
}: {
  className?: string | undefined;
  gold?: boolean | undefined;
}) {
  return (
    <span
      className={cn("qp-mark", gold && "qp-mark-gold", className)}
      role="img"
      aria-label="قامات"
    />
  );
}

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
