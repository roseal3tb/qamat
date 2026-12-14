/* التميز والتكريم — متميزو الشهر وأرشيف الشهور (كل شهر سجل مستقل لا يُستبدل) */
import { Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Award, BadgeCheck, Building2, FlaskConical, Star, Users } from "lucide-react";
import { RECOGNITION_KIND_LABEL, RECOGNITION_ORDER } from "@/lib/portal/constants";
import { useRecognitionEntries, useRecognitionPeriods } from "@/lib/portal/queries";
import { usePerms } from "@/lib/portal/session";
import type { RecognitionEntry, RecognitionPeriod } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import {
  Avatar,
  Chip,
  EmptyState,
  ErrorState,
  PButton,
  PageHeader,
  PageSkeleton,
  fmt,
  itemVariants,
  listVariants,
} from "../ui/kit";

export function OriginBadge({ period }: { period: RecognitionPeriod }) {
  return period.origin === "official" ? (
    <Chip tone="success" icon={BadgeCheck}>
      معتمد · منشور في موقع قامات
    </Chip>
  ) : (
    <Chip tone="gold" icon={FlaskConical}>
      سجل تجريبي
    </Chip>
  );
}

export function RecognitionPage({ periodId }: { periodId?: string | undefined }) {
  const { can } = usePerms();
  const navigate = useNavigate();
  const periods = useRecognitionPeriods();
  const visible = (periods.data ?? []).filter((p) => p.status === "published");
  const current = visible.find((p) => p.id === periodId) ?? visible[0];
  const entries = useRecognitionEntries(current?.id);

  if (periods.isError) return <ErrorState onRetry={() => void periods.refetch()} />;
  if (periods.isPending) return <PageSkeleton />;
  if (!current)
    return (
      <div>
        <PageHeader title="التميز والتكريم" />
        <EmptyState icon={Award} title="لا تكريمات منشورة بعد" />
      </div>
    );

  const list = entries.data ?? [];
  return (
    <div>
      <PageHeader
        eyebrow="متميزو الشهر"
        title="التميز والتكريم"
        subtitle="نحتفي بمن صنعوا الأثر كل شهر. لكل متميز شهادة يمكن تحميلها ومشاركتها."
        actions={
          can("recognition.manage") && (
            <Link to="/portal/admin/recognition">
              <PButton variant="secondary" icon={Award}>
                إدارة التكريم
              </PButton>
            </Link>
          )
        }
      />

      {/* أرشيف الشهور */}
      <nav aria-label="أرشيف الشهور" className="qp-scroll-x -mx-4 mb-5 px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-2 pb-1">
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() =>
                  void navigate({
                    to: "/portal/recognition",
                    search: { period: p.id },
                    replace: true,
                  })
                }
                aria-current={p.id === current.id ? "true" : undefined}
                className={cn(
                  "qp-tap inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] whitespace-nowrap transition-colors",
                  p.id === current.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-[var(--qp-line)] bg-white/60 hover:bg-white",
                )}
              >
                {p.label}
                {p.origin === "demo" && (
                  <FlaskConical className="size-3.5 opacity-70" aria-label="تجريبي" />
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section className="qp-hero mb-6 p-6 sm:p-8">
        <div className="qp-hero-grid" aria-hidden />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#c9ab7e]">
              <Star className="size-4" /> متميزو الشهر
            </span>
            <h2 className="mt-2 text-[clamp(1.6rem,3.5vw,2.3rem)] font-semibold text-[#f7f4ed]">
              {current.label}
            </h2>
            <p className="mt-1 text-[13px] text-[rgba(242,237,226,0.75)]">
              {fmt(list.length)} تكريم · {current.note}
            </p>
          </div>
          <span className="rounded-full bg-[#f7f4ed] p-0.5">
            <OriginBadge period={current} />
          </span>
        </div>
      </section>

      {entries.isPending ? (
        <PageSkeleton rows={1} />
      ) : (
        RECOGNITION_ORDER.map((kind) => {
          const group = list.filter((e) => e.kind === kind);
          if (!group.length) return null;
          const team = kind === "department" || kind === "committee";
          return (
            <section key={kind} className="mb-8" aria-label={RECOGNITION_KIND_LABEL[kind]}>
              <h3 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
                {team ? (
                  <Building2 className="size-4 text-accent-strong" />
                ) : (
                  <Users className="size-4 text-accent-strong" />
                )}
                {RECOGNITION_KIND_LABEL[kind]}
              </h3>
              <motion.ul
                variants={listVariants}
                initial="hidden"
                animate="show"
                className={cn(
                  "grid gap-3 sm:gap-4",
                  team
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
                )}
              >
                {group.map((e) => (
                  <motion.li key={e.id} variants={itemVariants}>
                    <EntryCard e={e} team={team} />
                  </motion.li>
                ))}
              </motion.ul>
            </section>
          );
        })
      )}
    </div>
  );
}

function EntryCard({ e, team }: { e: RecognitionEntry; team: boolean }) {
  return (
    <Link
      to="/portal/recognition/$id"
      params={{ id: e.id }}
      className={cn(
        "qp-card qp-card-hover group flex h-full gap-3 p-4",
        team ? "items-center" : "flex-col items-center px-3 py-5 text-center",
      )}
    >
      {team ? (
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--qp-gold-soft)] text-accent-strong">
          <Award className="size-6" />
        </span>
      ) : (
        <span className="relative">
          <span
            className="block rounded-full p-[2.5px]"
            style={{
              background:
                "conic-gradient(from 140deg, #d9bf94, #a88d68 38%, rgba(201,171,126,0.3) 68%, #d9bf94)",
            }}
          >
            <Avatar name={e.name} size={60} />
          </span>
          <span
            className="absolute -bottom-0.5 -end-0.5 grid size-6 place-items-center rounded-full bg-accent text-accent-foreground ring-[3px] ring-[#eef3f1]"
            aria-hidden
          >
            <Star className="size-3 fill-current" strokeWidth={0} />
          </span>
        </span>
      )}
      <span className="min-w-0">
        <b className="block text-[13.5px] leading-6">{e.name}</b>
        <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-5 text-muted-foreground">
          {e.title}
        </span>
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-1 text-[11px] font-medium text-accent-strong opacity-80 group-hover:opacity-100",
          team ? "ms-auto" : "mt-auto",
        )}
      >
        <Award className="size-3.5" /> الشهادة
      </span>
    </Link>
  );
}
