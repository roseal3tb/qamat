/* نوافذ سير المهمة: تحديث التقدم · التسليم · المراجعة */
import {
  CheckCircle2,
  Link2,
  PenLine,
  Plus,
  Send,
  Trash2,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import { dateTime } from "@/lib/portal/dates";
import { useAction } from "@/lib/portal/queries";
import { awardedPoints, submittedOnTime } from "@/lib/portal/rules";
import { services } from "@/lib/portal/services";
import { useSettings } from "@/lib/portal/session";
import type { Attachment, ReviewDecision, Task } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { PortalDialog } from "../ui/dialog";
import { AttachmentList, FilePicker } from "../ui/forms";
import { Field, Meter, PButton, fmt } from "../ui/kit";

const URL_RE = /^https?:\/\/\S+\.\S+/i;

export function ProgressDialog({
  task,
  open,
  onOpenChange,
}: {
  task: Task;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [value, setValue] = useState(task.progress);
  const [note, setNote] = useState("");
  const id = useId();
  useEffect(() => {
    if (open) {
      setValue(task.progress);
      setNote("");
    }
  }, [open, task.progress]);
  const save = useAction(() => services.tasks.updateProgress(task.id, value, note), {
    success: "حُدّث التقدم",
  });
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      dirty={value !== task.progress || !!note}
      title="تحديث التقدم"
      description="نسبة التقدم توضّح للقائد أين وصلت، ولا تؤثر على الساعات المعتمدة."
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            icon={TrendingUp}
            loading={save.isPending}
            onClick={() => save.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
          >
            حفظ
          </PButton>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="text-center">
          <span className="text-5xl font-semibold tabular-nums text-primary">{value}%</span>
          <Meter value={value} className="mt-4" />
        </div>
        <Field label="نسبة التقدم" htmlFor={id}>
          <input
            id={id}
            type="range"
            min={0}
            max={100}
            step={5}
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="qp-range"
          />
        </Field>
        <Field label="ملاحظة (اختياري)" hint="مثلًا: أنهيت المسودة الأولى">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={140}
            className="qp-input"
          />
        </Field>
      </div>
    </PortalDialog>
  );
}

export function SubmitDialog({
  task,
  open,
  onOpenChange,
}: {
  task: Task;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [note, setNote] = useState("");
  const [links, setLinks] = useState<string[]>([""]);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [askHours, setAskHours] = useState(false);
  const [hours, setHours] = useState(1);
  const [touched, setTouched] = useState(false);
  const ids = { note: useId(), hours: useId() };
  useEffect(() => {
    if (open) {
      setNote("");
      setLinks([""]);
      setFiles([]);
      setAskHours(false);
      setHours(1);
      setTouched(false);
    }
  }, [open]);
  const badLinks = links.map((l) => !!l.trim() && !URL_RE.test(l.trim()));
  const noteError = touched && !note.trim() ? "اكتب ملخصًا لما أنجزته" : undefined;
  const submit = useAction(
    () =>
      services.tasks.submit(task.id, {
        note,
        links: links.filter((l) => l.trim()),
        attachments: files,
        requestedHours: askHours ? hours : null,
      }),
    { success: "سُلّمت المهمة — ستصلك نتيجة المراجعة في الإشعارات" },
  );
  const resubmit = task.submissions.length > 0;
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      dirty={!!note || files.length > 0 || links.some((l) => l.trim())}
      title={resubmit ? "إعادة التسليم" : "تسليم المهمة"}
      description={`«${task.title}»`}
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            icon={Send}
            loading={submit.isPending}
            onClick={() => {
              setTouched(true);
              if (!note.trim() || badLinks.some(Boolean)) return;
              submit.mutate(undefined, { onSuccess: () => onOpenChange(false) });
            }}
          >
            تسليم للمراجعة
          </PButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {task.status === "changes_requested" && task.reviews.at(-1) && (
          <div className="rounded-2xl border border-[rgba(27,38,74,0.2)] bg-[rgba(27,38,74,0.05)] p-3.5 text-[13px] leading-7">
            <b className="mb-0.5 block text-[var(--qp-navy)]">ملاحظات المراجع</b>
            {task.reviews.at(-1)!.feedback}
          </div>
        )}
        <Field label="ماذا أنجزت؟" required htmlFor={ids.note} error={noteError}>
          <textarea
            id={ids.note}
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={1500}
            className="qp-input"
            aria-invalid={!!noteError || undefined}
            placeholder="ملخص قصير لما سلّمته وأين يجده المراجع"
          />
        </Field>
        <Field label="روابط التسليم" hint="رابط ملف، مجلد، تصميم، أو منشور">
          <div className="flex flex-col gap-2">
            {links.map((l, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    dir="ltr"
                    value={l}
                    onChange={(e) => setLinks(links.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder="https://"
                    aria-label={`رابط ${i + 1}`}
                    aria-invalid={badLinks[i] || undefined}
                    className="qp-input ps-9 text-start"
                  />
                </div>
                {links.length > 1 && (
                  <PButton
                    variant="ghost"
                    size="icon-sm"
                    aria-label="حذف الرابط"
                    onClick={() => setLinks(links.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="size-4" />
                  </PButton>
                )}
              </div>
            ))}
            {badLinks.some(Boolean) && (
              <p className="text-xs text-[var(--qp-danger)]">أدخل رابطًا صحيحًا يبدأ بـ https://</p>
            )}
            {links.length < 3 && (
              <button
                type="button"
                onClick={() => setLinks([...links, ""])}
                className="inline-flex w-fit items-center gap-1 text-xs font-medium text-accent-strong hover:underline"
              >
                <Plus className="size-3.5" /> إضافة رابط
              </button>
            )}
          </div>
        </Field>
        <Field label="المرفقات">
          <FilePicker value={files} onChange={setFiles} />
        </Field>
        <div className="qp-well p-3.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
            <input
              type="checkbox"
              checked={askHours}
              onChange={(e) => setAskHours(e.target.checked)}
              className="size-4 accent-[var(--qp-teal)]"
            />
            احتجت وقتًا أطول من التقدير ({fmt(task.estimatedHours)} ساعة)
          </label>
          {askHours && (
            <div className="mt-3 flex items-center gap-2">
              <label htmlFor={ids.hours} className="text-xs text-muted-foreground">
                ساعات إضافية مطلوبة
              </label>
              <input
                id={ids.hours}
                type="number"
                min={0.5}
                max={40}
                step={0.5}
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="qp-input w-24"
              />
            </div>
          )}
        </div>
      </div>
    </PortalDialog>
  );
}

export function ReviewDialog({
  task,
  open,
  onOpenChange,
  assigneeName,
}: {
  task: Task;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  assigneeName: string;
}) {
  const settings = useSettings();
  const last = task.submissions.at(-1);
  const onTime = submittedOnTime(task);
  const suggestedHours = task.estimatedHours + (last?.requestedHours ?? 0);
  const [decision, setDecision] = useState<ReviewDecision>("approved");
  const [hours, setHours] = useState(suggestedHours);
  const [points, setPoints] = useState(0);
  const [pointsEdited, setPointsEdited] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [touched, setTouched] = useState(false);
  const ids = { h: useId(), p: useId(), f: useId() };
  useEffect(() => {
    if (open) {
      setDecision("approved");
      setHours(suggestedHours);
      setPointsEdited(false);
      setFeedback("");
      setTouched(false);
    }
  }, [open, suggestedHours]);
  useEffect(() => {
    if (!pointsEdited) setPoints(awardedPoints(task.priority, hours || 0, onTime, settings.points));
  }, [hours, pointsEdited, onTime, task.priority, settings.points]);
  const feedbackError =
    touched && decision !== "approved" && feedback.trim().length < 3
      ? "اكتب ملاحظة توضّح المطلوب"
      : undefined;
  const review = useAction(
    () =>
      services.tasks.review(task.id, {
        decision,
        feedback,
        approvedHours: hours,
        awardedPoints: points,
      }),
    {
      success:
        decision === "approved"
          ? "اعتُمدت المهمة وأُضيفت الساعات والنقاط للعضو"
          : decision === "rejected"
            ? "رُفض التسليم وأُبلغ العضو"
            : "أُرسل طلب التعديل للعضو",
    },
  );
  const options: {
    value: ReviewDecision;
    label: string;
    hint: string;
    icon: typeof CheckCircle2;
    tone: string;
  }[] = [
    {
      value: "approved",
      label: "اعتماد",
      hint: "تُضاف الساعات والنقاط",
      icon: CheckCircle2,
      tone: "var(--qp-success)",
    },
    {
      value: "changes_requested",
      label: "طلب تعديل",
      hint: "تعود للعضو مع ملاحظاتك",
      icon: PenLine,
      tone: "var(--qp-navy)",
    },
    {
      value: "rejected",
      label: "رفض",
      hint: "تُغلق دون ساعات",
      icon: XCircle,
      tone: "var(--qp-danger)",
    },
  ];
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      dirty={!!feedback}
      title="مراجعة التسليم"
      description={`${assigneeName} · «${task.title}»`}
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            variant={decision === "rejected" ? "danger" : "primary"}
            loading={review.isPending}
            onClick={() => {
              setTouched(true);
              if (decision !== "approved" && feedback.trim().length < 3) return;
              review.mutate(undefined, { onSuccess: () => onOpenChange(false) });
            }}
          >
            {decision === "approved"
              ? "اعتماد المهمة"
              : decision === "rejected"
                ? "رفض التسليم"
                : "إرسال طلب التعديل"}
          </PButton>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="qp-well flex flex-col gap-3 p-4">
          <b className="text-[13px]">آخر تسليم</b>
          {last ? (
            <>
              <span className="text-xs text-muted-foreground">
                {dateTime(last.at)} · {onTime ? "في الموعد" : "بعد الموعد"}
              </span>
              <p className="whitespace-pre-line text-[13px] leading-7">{last.note}</p>
              {last.links.map((l) => (
                <a
                  key={l}
                  href={l}
                  target="_blank"
                  rel="noreferrer noopener"
                  dir="ltr"
                  className="truncate text-start text-xs text-primary underline"
                >
                  {l}
                </a>
              ))}
              {last.attachments.length > 0 && <AttachmentList items={last.attachments} />}
              {last.requestedHours && (
                <span className="rounded-xl bg-[var(--qp-gold-soft)] px-3 py-2 text-xs text-accent-strong">
                  طلب {fmt(last.requestedHours)} ساعة إضافية فوق التقدير
                </span>
              )}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">لا يوجد تسليم</span>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium">القرار</legend>
            <div className="grid grid-cols-3 gap-2">
              {options.map((o) => (
                <label
                  key={o.value}
                  className={cn(
                    "qp-tap flex cursor-pointer flex-col items-center gap-1 rounded-2xl border p-3 text-center transition-colors",
                    decision === o.value
                      ? "bg-white"
                      : "border-[var(--qp-line)] bg-white/40 hover:bg-white/70",
                  )}
                  style={
                    decision === o.value
                      ? {
                          borderColor: o.tone,
                          boxShadow: `0 0 0 3px color-mix(in srgb, ${o.tone} 12%, transparent)`,
                        }
                      : undefined
                  }
                >
                  <input
                    type="radio"
                    name="decision"
                    value={o.value}
                    checked={decision === o.value}
                    onChange={() => setDecision(o.value)}
                    className="sr-only"
                  />
                  <o.icon className="size-5" style={{ color: o.tone }} />
                  <b className="text-[13px]">{o.label}</b>
                  <span className="text-[10.5px] leading-4 text-muted-foreground">{o.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {decision === "approved" && (
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="الساعات المعتمدة"
                htmlFor={ids.h}
                hint={`التقدير: ${fmt(task.estimatedHours)}`}
              >
                <input
                  id={ids.h}
                  type="number"
                  min={0}
                  max={80}
                  step={0.5}
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                  className="qp-input"
                />
              </Field>
              <Field
                label="النقاط"
                htmlFor={ids.p}
                hint={
                  pointsEdited
                    ? "قيمة معدّلة يدويًا"
                    : onTime
                      ? `تشمل +${settings.points.onTimeBonus} للالتزام بالموعد`
                      : `بعد خصم ${settings.points.latePenalty} للتأخير`
                }
              >
                <input
                  id={ids.p}
                  type="number"
                  min={0}
                  value={points}
                  onChange={(e) => {
                    setPoints(Number(e.target.value));
                    setPointsEdited(true);
                  }}
                  className="qp-input"
                />
              </Field>
            </div>
          )}
          <Field
            label={decision === "approved" ? "ملاحظة للعضو (اختياري)" : "ما المطلوب؟"}
            required={decision !== "approved"}
            htmlFor={ids.f}
            error={feedbackError}
          >
            <textarea
              id={ids.f}
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              maxLength={1500}
              className="qp-input"
              aria-invalid={!!feedbackError || undefined}
            />
          </Field>
        </div>
      </div>
    </PortalDialog>
  );
}
