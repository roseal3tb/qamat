/* ملف تكريم فردي + معاينة الشهادة وتحميلها ومشاركتها */
import { Link } from "@tanstack/react-router";
import { Award, CalendarDays, Quote, UserRound } from "lucide-react";
import { RECOGNITION_KIND_LABEL } from "@/lib/portal/constants";
import { fullDate } from "@/lib/portal/dates";
import { useDirectory, useRecognitionEntry } from "@/lib/portal/queries";
import { PortalNotFound } from "../guards";
import { Avatar, Chip, ErrorState, PButton, PageHeader, PageSkeleton, Panel } from "../ui/kit";
import { CertificatePreview } from "./Certificate";
import { OriginBadge } from "./RecognitionPage";

export function RecognitionEntryPage({ id }: { id: string }) {
  const q = useRecognitionEntry(id);
  const { dir } = useDirectory();
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (q.isPending) return <PageSkeleton rows={1} />;
  if (!q.data) return <PortalNotFound title="التكريم غير موجود" />;
  const { entry, period } = q.data;
  const member = dir?.member(entry.memberId);
  const dept = dir?.department(entry.departmentId);
  return (
    <div>
      <PageHeader
        back={{ to: "/portal/recognition", label: "التميز والتكريم" }}
        title={entry.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-1.5">
            <Chip tone="gold" icon={Award}>{`متميزو ${period.label}`}</Chip>
            <OriginBadge period={period} />
          </span>
        }
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CertificatePreview entry={entry} period={period} />
        </div>
        <aside className="flex flex-col gap-5 lg:col-span-4">
          <Panel title="عن التكريم">
            <div className="flex items-center gap-3">
              <Avatar name={entry.name} src={member?.avatar} size={52} ring="#a88d68" />
              <div className="min-w-0">
                <b className="block truncate">{entry.name}</b>
                <span className="block text-xs text-muted-foreground">{entry.title}</span>
              </div>
            </div>
            <dl className="mt-5 flex flex-col gap-3 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">الفئة</dt>
                <dd className="font-medium">{RECOGNITION_KIND_LABEL[entry.kind]}</dd>
              </div>
              {dept && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">الإدارة</dt>
                  <dd className="font-medium">{dept.name}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarDays className="size-3.5" /> تاريخ النشر
                </dt>
                <dd className="font-medium">
                  {period.publishedAt ? fullDate(period.publishedAt.slice(0, 10)) : "مسودة"}
                </dd>
              </div>
            </dl>
            {entry.citation && (
              <blockquote className="qp-well mt-5 flex gap-2.5 p-4 text-[13px] leading-7">
                <Quote className="size-4 shrink-0 text-accent-strong" aria-hidden />
                {entry.citation}
              </blockquote>
            )}
            {!entry.memberId && entry.kind !== "department" && entry.kind !== "committee" && (
              <p className="mt-4 text-[11.5px] leading-5 text-muted-foreground">
                الاسم كما نُشر في صفحة متميزي الشهر، ولم يُطابق تلقائيًا مع حساب في البوابة.
              </p>
            )}
            {member && (
              <Link to="/portal/community/$id" params={{ id: member.id }} className="mt-4 block">
                <PButton variant="secondary" icon={UserRound} className="w-full">
                  الملف الشخصي
                </PButton>
              </Link>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
