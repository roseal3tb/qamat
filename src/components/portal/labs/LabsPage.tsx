/* مختبرات قامات — تجربة «قريبًا» مبنية على مجالات قامات الستة */
import { motion } from "framer-motion";
import {
  BellPlus,
  BellRing,
  ChartLine,
  Coins,
  Cpu,
  FlaskConical,
  Megaphone,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useAction, useLabs } from "@/lib/portal/queries";
import { services } from "@/lib/portal/services";
import type { Lab } from "@/lib/portal/types";
import {
  Chip,
  ErrorState,
  PButton,
  PageHeader,
  Skeleton,
  fmt,
  itemVariants,
  listVariants,
} from "../ui/kit";

const ICON: Record<Lab["icon"], typeof Cpu> = {
  megaphone: Megaphone,
  chart: ChartLine,
  coins: Coins,
  target: Target,
  cpu: Cpu,
  shield: ShieldCheck,
};

export function LabsPage() {
  const labs = useLabs();
  const toggle = useAction((id: string) => services.labs.toggleInterest(id), {
    success: (on) => (on ? "سنبلغك فور إطلاق المختبر" : "أُلغي التنبيه"),
  });
  return (
    <div>
      <PageHeader
        eyebrow="قريبًا"
        title="مختبرات قامات"
        subtitle="مساحات تطبيقية قادمة في مجالات قامات — تجارب قصيرة وتحديات حقيقية تتعلم فيها بالممارسة."
      />

      <section className="qp-hero mb-6 overflow-hidden p-6 sm:p-10">
        <div className="qp-hero-grid" aria-hidden />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -end-10 -top-10 size-64 rounded-full bg-[radial-gradient(circle,rgba(201,171,126,0.35),transparent_65%)]"
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
        />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[rgba(201,171,126,0.4)] bg-white/5 px-3 py-1 text-xs font-semibold text-[#c9ab7e]">
            <FlaskConical className="size-3.5" /> قيد التجهيز
          </span>
          <h2 className="mt-4 text-[clamp(1.6rem,3.6vw,2.4rem)] font-semibold leading-[1.35] text-[#f7f4ed]">
            من المعرفة إلى التجربة… إلى الأثر
          </h2>
          <p className="mt-3 text-[14px] leading-8 text-[rgba(242,237,226,0.78)]">
            نجهّز المختبرات لتكون امتدادًا عمليًا لرحلة عضو قامات. سجّل اهتمامك بالمجال الأقرب لك،
            وسنبلغك عبر الإشعارات فور فتح التسجيل.
          </p>
        </div>
      </section>

      {labs.isError ? (
        <ErrorState onRetry={() => void labs.refetch()} />
      ) : !labs.data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : (
        <motion.ul
          variants={listVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {labs.data.map((l, i) => {
            const Icon = ICON[l.icon];
            return (
              <motion.li
                key={l.id}
                variants={itemVariants}
                className="qp-card qp-card-hover relative flex flex-col gap-4 overflow-hidden p-5"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute -end-6 -top-6 text-[7rem] font-semibold leading-none text-[rgba(25,71,76,0.05)]"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="relative flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-[linear-gradient(150deg,#1b264a,#19474c)] text-[#e3cba5] shadow-[0_10px_24px_rgba(25,71,76,0.25)]">
                    <Icon className="size-6" />
                  </span>
                  <Chip tone="gold" dot>
                    قريبًا
                  </Chip>
                </div>
                <div className="relative">
                  <h3 className="text-[16px] font-semibold">{l.name}</h3>
                  <p className="mt-1.5 text-[13px] leading-7 text-muted-foreground">{l.summary}</p>
                </div>
                <div className="relative mt-auto flex items-center justify-between gap-2 border-t border-[var(--qp-line)] pt-4">
                  <span className="text-xs text-muted-foreground">
                    {l.interestCount ? `${fmt(l.interestCount)} مهتم` : "كن أول المهتمين"}
                  </span>
                  <PButton
                    size="sm"
                    variant={l.interested ? "secondary" : "primary"}
                    icon={l.interested ? BellRing : BellPlus}
                    loading={toggle.isPending && toggle.variables === l.id}
                    onClick={() => toggle.mutate(l.id)}
                    aria-pressed={l.interested}
                  >
                    {l.interested ? "سنبلغك" : "أبلغني عند الإطلاق"}
                  </PButton>
                </div>
              </motion.li>
            );
          })}
        </motion.ul>
      )}
      <p className="mt-6 text-center text-xs text-muted-foreground">
        المختبرات مبنية على مجالات قامات المعلنة، وتفاصيل كل مختبر تُعلن رسميًا عند اعتمادها.
      </p>
    </div>
  );
}
