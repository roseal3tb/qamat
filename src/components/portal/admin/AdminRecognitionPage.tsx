/* إدارة التكريم — سجل لكل شهر، اقتراح من لوحة الصدارة، إضافة، ونشر (دون استبدال أي شهر سابق) */
import { Link } from "@tanstack/react-router";
import { Award, CalendarPlus, Eye, Lock, Plus, Send, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { RECOGNITION_KIND_LABEL, RECOGNITION_ORDER } from "@/lib/portal/constants";
import { addMonths, currentMonth, monthLabel } from "@/lib/portal/dates";
import {
  useAction,
  useDirectory,
  useRecognitionEntries,
  useRecognitionPeriods,
} from "@/lib/portal/queries";
import { services } from "@/lib/portal/services";
import type { RecognitionKind, RecognitionPeriod } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { OriginBadge } from "../recognition/RecognitionPage";
import { ConfirmDialog, PortalDialog } from "../ui/dialog";
import { MemberPicker } from "../ui/forms";
import {
  Avatar,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Field,
  PButton,
  Skeleton,
  fmt,
} from "../ui/kit";
import { AdminHeader } from "./shared";

export function AdminRecognitionPage() {
  const periods = useRecognitionPeriods();
  const [selected, setSelected] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const list = periods.data ?? [];
  const current =
    list.find((p) => p.id === selected) ?? list.find((p) => p.status === "draft") ?? list[0];
  useEffect(() => {
    if (!selected && current) setSelected(current.id);
  }, [selected, current]);

  if (periods.isError) return <ErrorState onRetry={() => void periods.refetch()} />;
  return (
    <div>
      <AdminHeader
        title="إدارة التكريم"
        subtitle="لكل شهر سجل مستقل يُحفظ في الأرشيف. السجل الرسمي المنشور في الموقع للقراءة فقط."
        actions={
          <PButton icon={CalendarPlus} onClick={() => setCreateOpen(true)}>
            شهر جديد
          </PButton>
        }
      />
      {periods.isPending ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <nav aria-label="الشهور" className="qp-scroll-x -mx-4 px-4 lg:mx-0 lg:px-0">
            <ul className="flex gap-2 lg:flex-col">
              {list.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(p.id)}
                    aria-current={p.id === current?.id ? "true" : undefined}
                    className={cn(
                      "qp-tap flex w-full min-w-[11rem] items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-start transition-colors",
                      p.id === current?.id
                        ? "border-primary bg-white"
                        : "border-[var(--qp-line)] bg-white/40 hover:bg-white/70",
                    )}
                  >
                    <span>
                      <b className="block text-[13.5px]">{p.label}</b>
                      <span className="text-[11px] text-muted-foreground">
                        {p.status === "draft" ? "مسودة" : "منشور"} ·{" "}
                        {p.origin === "official" ? "رسمي" : "تجريبي"}
                      </span>
                    </span>
                    {p.origin === "official" && (
                      <Lock className="size-3.5 text-muted-foreground" aria-label="للقراءة فقط" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          {current ? (
            <PeriodEditor period={current} />
          ) : (
            <EmptyState icon={Award} title="لا سجلات بعد" />
          )}
        </div>
      )}
      <CreatePeriodDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        existing={list.map((p) => p.month)}
        onCreated={setSelected}
      />
    </div>
  );
}

function PeriodEditor({ period }: { period: RecognitionPeriod }) {
  const entries = useRecognitionEntries(period.id);
  const { dir } = useDirectory();
  const [add, setAdd] = useState(false);
  const [publish, setPublish] = useState(false);
  const [remove, setRemove] = useState<string | null>(null);
  const locked = period.origin === "official";
  const draft = period.status === "draft";
  const suggest = useAction(() => services.recognition.suggest(period.id), {
    success: (n) => (n ? `أُضيف ${n} مقترحًا من لوحة الصدارة` : "لا مقترحات جديدة لهذا الشهر"),
  });
  const pub = useAction(() => services.recognition.publish(period.id), {
    success: "نُشر متميزو الشهر وأُشعر المكرمون",
  });
  const del = useAction((id: string) => services.recognition.removeEntry(id), {
    success: "حُذف من المسودة",
  });
  const list = entries.data ?? [];
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">متميزو {period.label}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <OriginBadge period={period} />
            <Chip tone={draft ? "navy" : "teal"} dot>
              {draft ? "مسودة" : "منشور"}
            </Chip>
            <span className="text-xs text-muted-foreground">{period.note}</span>
          </div>
        </div>
        {!locked && (
          <div className="flex flex-wrap gap-2">
            {draft && (
              <>
                <PButton
                  variant="secondary"
                  size="sm"
                  icon={Sparkles}
                  loading={suggest.isPending}
                  onClick={() => suggest.mutate(undefined)}
                >
                  اقتراح من لوحة الصدارة
                </PButton>
                <PButton variant="secondary" size="sm" icon={Plus} onClick={() => setAdd(true)}>
                  إضافة
                </PButton>
                <PButton
                  size="sm"
                  icon={Send}
                  disabled={!list.length}
                  onClick={() => setPublish(true)}
                >
                  نشر
                </PButton>
              </>
            )}
            {!draft && (
              <PButton variant="secondary" size="sm" icon={Plus} onClick={() => setAdd(true)}>
                إضافة متميز
              </PButton>
            )}
          </div>
        )}
      </div>
      {entries.isPending ? (
        <Skeleton className="h-40" />
      ) : list.length === 0 ? (
        <EmptyState
          icon={Award}
          title="لا متميزين بعد"
          description="ابدأ باقتراحات لوحة الصدارة ثم عدّل القائمة قبل النشر."
        />
      ) : (
        RECOGNITION_ORDER.map((kind) => {
          const group = list.filter((e) => e.kind === kind);
          if (!group.length) return null;
          return (
            <section key={kind} className="mb-5">
              <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                {RECOGNITION_KIND_LABEL[kind]} ({fmt(group.length)})
              </h3>
              <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {group.map((e) => (
                  <li key={e.id} className="qp-well flex items-center gap-3 p-3">
                    <Avatar name={e.name} src={dir?.member(e.memberId)?.avatar} size={36} />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[13px]">{e.name}</b>
                      <span className="block truncate text-[11.5px] text-muted-foreground">
                        {e.title}
                      </span>
                    </span>
                    <Link
                      to="/portal/recognition/$id"
                      params={{ id: e.id }}
                      aria-label={`شهادة ${e.name}`}
                      className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-white hover:text-primary"
                    >
                      <Eye className="size-4" />
                    </Link>
                    {!locked && draft && (
                      <button
                        type="button"
                        aria-label={`حذف ${e.name}`}
                        onClick={() => setRemove(e.id)}
                        className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--qp-danger-soft)] hover:text-[var(--qp-danger)]"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
      {!draft && !locked && (
        <p className="mt-2 text-xs text-muted-foreground">
          السجل منشور: يمكن إضافة متميزين جدد، ولا يُحذف أي تكريم منشور حفاظًا على الأرشيف.
        </p>
      )}
      <AddEntryDialog open={add} onOpenChange={setAdd} periodId={period.id} label={period.label} />
      <ConfirmDialog
        open={publish}
        onOpenChange={setPublish}
        title={`نشر متميزي ${period.label}؟`}
        description={`سيظهر ${fmt(list.length)} تكريمًا في صفحة التميز، ويصل إشعار لكل مكرّم.`}
        confirmLabel="نشر"
        loading={pub.isPending}
        onConfirm={() => pub.mutate(undefined, { onSuccess: () => setPublish(false) })}
      />
      <ConfirmDialog
        open={!!remove}
        onOpenChange={(o) => !o && setRemove(null)}
        title="حذف من المسودة؟"
        tone="danger"
        confirmLabel="حذف"
        loading={del.isPending}
        onConfirm={() => remove && del.mutate(remove, { onSuccess: () => setRemove(null) })}
      />
    </Card>
  );
}

function CreatePeriodDialog({
  open,
  onOpenChange,
  existing,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  existing: string[];
  onCreated: (id: string) => void;
}) {
  const options = useMemo(() => [0, -1, -2, 1].map((n) => addMonths(currentMonth(), n)), []);
  const [month, setMonth] = useState(currentMonth());
  const create = useAction((m: string) => services.recognition.createPeriod(m), {
    success: (p) => `أُنشئ سجل ${p.label}`,
  });
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="سجل تكريم جديد"
      description="ينشأ كمسودة. الشهور السابقة تبقى كما هي."
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            disabled={existing.includes(month)}
            loading={create.isPending}
            onClick={() =>
              create.mutate(month, { onSuccess: (p) => (onCreated(p.id), onOpenChange(false)) })
            }
          >
            إنشاء
          </PButton>
        </>
      }
    >
      <Field
        label="الشهر"
        hint={existing.includes(month) ? "يوجد سجل لهذا الشهر — افتحه من القائمة" : undefined}
      >
        <input
          type="month"
          className="qp-input"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      </Field>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMonth(m)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs",
              month === m ? "border-primary bg-[var(--qp-teal-soft)]" : "border-[var(--qp-line)]",
            )}
          >
            {monthLabel(m)}
          </button>
        ))}
      </div>
    </PortalDialog>
  );
}

function AddEntryDialog({
  open,
  onOpenChange,
  periodId,
  label,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  periodId: string;
  label: string;
}) {
  const { dir } = useDirectory();
  const [kind, setKind] = useState<RecognitionKind>("member");
  const [member, setMember] = useState<string[]>([]);
  const [dept, setDept] = useState("");
  const [committee, setCommittee] = useState("");
  const [citation, setCitation] = useState("");
  useEffect(() => {
    if (open) {
      setKind("member");
      setMember([]);
      setDept("");
      setCommittee("");
      setCitation(`تقديرًا لعطائه المتميز خلال ${label}`);
    }
  }, [open, label]);
  const team = kind === "department" || kind === "committee";
  const m = dir?.member(member[0]);
  const d = dir?.department(dept);
  const c = dir?.committee(committee);
  const save = useAction(
    () =>
      services.recognition.addEntry(periodId, {
        kind,
        memberId: team ? null : (m?.id ?? null),
        departmentId:
          kind === "department"
            ? (d?.id ?? null)
            : kind === "committee"
              ? (c?.departmentId ?? null)
              : (m?.departmentId ?? null),
        name: team
          ? kind === "department"
            ? (d?.name ?? "")
            : (c?.name ?? "")
          : (m?.fullName ?? ""),
        title: team
          ? kind === "department"
            ? "الإدارة المتميزة"
            : "لجنة متميزة"
          : (m?.position ?? ""),
        citation,
      }),
    { success: "أُضيف للتكريم" },
  );
  const valid = team ? (kind === "department" ? !!d : !!c) : !!m;
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={`إضافة متميز · ${label}`}
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            disabled={!valid}
            loading={save.isPending}
            onClick={() => save.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
          >
            إضافة
          </PButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="الفئة">
          <select
            className="qp-input"
            value={kind}
            onChange={(e) => setKind(e.target.value as RecognitionKind)}
          >
            {RECOGNITION_ORDER.map((k) => (
              <option key={k} value={k}>
                {RECOGNITION_KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </Field>
        {kind === "department" && (
          <Field label="الإدارة">
            <select className="qp-input" value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">اختر</option>
              {(dir?.departments ?? []).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {kind === "committee" && (
          <Field label="اللجنة">
            <select
              className="qp-input"
              value={committee}
              onChange={(e) => setCommittee(e.target.value)}
            >
              <option value="">اختر</option>
              {(dir?.committees ?? []).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {!team && (
          <Field label="العضو">
            <MemberPicker
              label="اختيار العضو"
              members={(dir?.members ?? []).filter((x) => x.status !== "archived")}
              value={member}
              onChange={setMember}
              multiple={false}
            />
          </Field>
        )}
        <Field label="نص التكريم" hint="يظهر في الشهادة">
          <textarea
            className="qp-input"
            rows={2}
            value={citation}
            onChange={(e) => setCitation(e.target.value)}
            maxLength={160}
          />
        </Field>
      </div>
    </PortalDialog>
  );
}
