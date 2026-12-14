/* تفاصيل المهمة — العمل، التسليم، المراجعة، التعليقات، والسجل */
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  CalendarClock,
  ClipboardCheck,
  Clock3,
  FileClock,
  Hand,
  History,
  Link2,
  MessageCircle,
  PencilLine,
  Play,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { PortalError } from "@/lib/portal/errors";
import { dateTime, fullDate, relativeTime, todayISO } from "@/lib/portal/dates";
import {
  canClaimTask,
  canManageTask,
  canReviewTask,
  canWorkOnTask,
} from "@/lib/portal/permissions";
import { useAction, useDirectory, useTask, useTaskComments } from "@/lib/portal/queries";
import { effectiveStatus, submittedOnTime } from "@/lib/portal/rules";
import { services } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import type { Task } from "@/lib/portal/types";
import { commentSchema } from "@/lib/portal/validators";
import { cn } from "@/lib/utils";
import { PortalNotFound, Unauthorized } from "../guards";
import { ConfirmDialog } from "../ui/dialog";
import { AttachmentList } from "../ui/forms";
import {
  Avatar,
  Chip,
  EmptyState,
  ErrorState,
  Meter,
  PButton,
  PageHeader,
  PageSkeleton,
  Panel,
  PriorityBadge,
  StatusBadge,
  fmt,
} from "../ui/kit";
import { DueIndicator } from "./shared";
import { ProgressDialog, ReviewDialog, SubmitDialog } from "./TaskDialogs";
import { TaskFormDialog } from "./TaskFormDialog";

export function TaskDetailPage({ id }: { id: string }) {
  const q = useTask(id);
  if (q.isError) {
    const e = q.error;
    if (e instanceof PortalError && e.code === "forbidden")
      return <Unauthorized message="هذه المهمة خارج نطاقك." />;
    return <ErrorState onRetry={() => void q.refetch()} />;
  }
  if (q.isPending) return <PageSkeleton rows={2} />;
  if (!q.data) return <PortalNotFound title="المهمة غير موجودة" />;
  return <TaskDetail task={q.data} />;
}

function TaskDetail({ task }: { task: Task }) {
  const { me, rp } = usePerms();
  const { dir } = useDirectory();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<
    "progress" | "submit" | "review" | "edit" | "archive" | null
  >(null);
  const today = todayISO();
  const status = effectiveStatus(task, today);
  const assignee = dir?.member(task.assigneeId);
  const mine = canWorkOnTask(me, task);
  const canReview = task.status === "in_review" && canReviewTask(me, rp, task);
  const canManage = canManageTask(me, rp, task);
  const canClaim = canClaimTask(me, task, today) && task.assigneeId === null;
  const active = ["new", "in_progress", "changes_requested"].includes(task.status);
  const start = useAction(() => services.tasks.start(task.id), {
    success: "بالتوفيق! بدأت العمل على المهمة",
  });
  const claim = useAction(() => services.tasks.claim(task.id), { success: "استلمت المهمة" });
  const archive = useAction(() => services.tasks.setArchived(task.id, !task.archived), {
    success: task.archived ? "استُعيدت المهمة" : "أُرشفت المهمة",
  });
  const lastReview = task.reviews.at(-1);

  return (
    <div>
      <PageHeader
        back={{ to: "/portal/tasks", label: "المهام" }}
        title={task.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={status} />
            <PriorityBadge priority={task.priority} />
            {task.assigneeId === null && (
              <Chip tone="teal">{`مفتوحة · ${fmt(task.seats ?? 0)} مقاعد متبقية`}</Chip>
            )}
            {task.archived && <Chip tone="muted">مؤرشفة</Chip>}
            {task.source === "demo" && <Chip tone="gold">بيانات تجريبية</Chip>}
          </span>
        }
        actions={
          <>
            {mine && task.status === "new" && !task.archived && (
              <PButton
                icon={Play}
                loading={start.isPending}
                onClick={() => start.mutate(undefined)}
              >
                بدء العمل
              </PButton>
            )}
            {mine && active && !task.archived && (
              <>
                <PButton
                  variant="secondary"
                  icon={TrendingUp}
                  onClick={() => setDialog("progress")}
                >
                  تحديث التقدم
                </PButton>
                <PButton icon={Send} onClick={() => setDialog("submit")}>
                  {task.submissions.length ? "إعادة التسليم" : "تسليم المهمة"}
                </PButton>
              </>
            )}
            {canClaim && (
              <PButton
                icon={Hand}
                loading={claim.isPending}
                onClick={() =>
                  claim.mutate(undefined, {
                    onSuccess: (nid) =>
                      void navigate({ to: "/portal/tasks/$id", params: { id: nid } }),
                  })
                }
              >
                استلام المهمة
              </PButton>
            )}
            {canReview && (
              <PButton icon={ClipboardCheck} onClick={() => setDialog("review")}>
                مراجعة التسليم
              </PButton>
            )}
            {canManage &&
              !task.archived &&
              task.status !== "completed" &&
              task.status !== "rejected" && (
                <PButton variant="secondary" icon={PencilLine} onClick={() => setDialog("edit")}>
                  تعديل
                </PButton>
              )}
            {canManage && (
              <PButton
                variant="ghost"
                icon={task.archived ? ArchiveRestore : Archive}
                onClick={() => setDialog("archive")}
              >
                {task.archived ? "استعادة" : "أرشفة"}
              </PButton>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          {lastReview &&
            lastReview.decision !== "approved" &&
            (task.status === "changes_requested" || task.status === "rejected") && (
              <div
                className={cn(
                  "qp-card border-s-4 p-5",
                  task.status === "rejected"
                    ? "border-s-[var(--qp-danger)]"
                    : "border-s-[var(--qp-navy)]",
                )}
                role="note"
              >
                <b className="text-sm">
                  {task.status === "rejected" ? "لم يُعتمد التسليم" : "مطلوب تعديل"}
                </b>
                <p className="mt-1.5 whitespace-pre-line text-[13.5px] leading-7">
                  {lastReview.feedback}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {dir?.member(lastReview.reviewerId)?.fullName} · {relativeTime(lastReview.at)}
                </p>
              </div>
            )}

          <Panel title="الوصف">
            <p className="whitespace-pre-line text-[14px] leading-8 text-foreground/90">
              {task.description || "لا يوجد وصف."}
            </p>
            {task.attachments.length > 0 && (
              <div className="mt-4">
                <h3 className="mb-2 text-xs font-medium text-muted-foreground">مرفقات المهمة</h3>
                <AttachmentList items={task.attachments} />
              </div>
            )}
          </Panel>

          {task.assigneeId && (
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="التقدم والساعات">
              <div className="qp-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-muted-foreground">تقدّم العمل</span>
                  <b className="text-2xl tabular-nums text-primary">{task.progress}%</b>
                </div>
                <Meter value={task.progress} className="mt-3" label="تقدم المهمة" />
                <p className="mt-2 text-[11.5px] text-muted-foreground">
                  يحدّثه العضو — لا يُحتسب ساعات
                </p>
              </div>
              <div className="qp-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-muted-foreground">الساعات المعتمدة</span>
                  <b className="text-2xl tabular-nums text-accent-strong">
                    {task.approvedHours !== null ? fmt(task.approvedHours) : "—"}
                  </b>
                </div>
                <p className="mt-3 text-[12px] leading-6 text-muted-foreground">
                  التقدير {fmt(task.estimatedHours)} ساعة ·{" "}
                  {task.awardedPoints !== null
                    ? `${fmt(task.awardedPoints)} نقطة مُنحت`
                    : `${fmt(task.points)} نقطة متوقعة`}
                </p>
                <p className="text-[11.5px] text-muted-foreground">تُعتمد عند المراجعة فقط</p>
              </div>
            </section>
          )}

          <Panel title={`التسليمات (${fmt(task.submissions.length)})`} icon={FileClock}>
            {task.submissions.length === 0 ? (
              <EmptyState
                icon={Send}
                title="لم يُسلَّم بعد"
                description={mine ? "عند الانتهاء، سلّم المهمة بملخص وروابط أو مرفقات." : undefined}
              />
            ) : (
              <ol className="flex flex-col gap-3">
                {[...task.submissions].reverse().map((s, i) => {
                  const review = task.reviews.find((r) => r.at > s.at);
                  return (
                    <li key={s.id} className="qp-well p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <b className="text-[13px]">{i === 0 ? "آخر تسليم" : `تسليم سابق`}</b>
                        <span className="text-xs text-muted-foreground">
                          {dateTime(s.at)} ·{" "}
                          {s.at.slice(0, 10) <= task.deadline ? "في الموعد" : "بعد الموعد"}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-[13.5px] leading-7">{s.note}</p>
                      {s.links.length > 0 && (
                        <ul className="mt-2 flex flex-col gap-1">
                          {s.links.map((l) => (
                            <li key={l}>
                              <a
                                href={l}
                                target="_blank"
                                rel="noreferrer noopener"
                                dir="ltr"
                                className="inline-flex max-w-full items-center gap-1.5 truncate text-xs text-primary underline"
                              >
                                <Link2 className="size-3.5 shrink-0" /> {l}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                      {s.attachments.length > 0 && (
                        <div className="mt-3">
                          <AttachmentList items={s.attachments} />
                        </div>
                      )}
                      {s.requestedHours && (
                        <Chip
                          tone="gold"
                          className="mt-3"
                        >{`طلب ${fmt(s.requestedHours)} ساعة إضافية`}</Chip>
                      )}
                      {review && (
                        <div className="mt-3 border-t border-[var(--qp-line)] pt-3 text-[13px]">
                          <span className="font-medium">
                            {review.decision === "approved"
                              ? "✓ اعتُمد"
                              : review.decision === "rejected"
                                ? "رُفض"
                                : "طُلب تعديل"}
                          </span>
                          {review.approvedHours !== null && (
                            <span className="text-muted-foreground">
                              {" "}
                              · {fmt(review.approvedHours)} ساعة · {fmt(review.awardedPoints ?? 0)}{" "}
                              نقطة
                            </span>
                          )}
                          {review.feedback && (
                            <p className="mt-1 text-muted-foreground">{review.feedback}</p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>

          <Comments task={task} />
        </div>

        <aside className="flex flex-col gap-5 lg:col-span-4">
          <Panel title="التفاصيل">
            <dl className="flex flex-col gap-3.5 text-[13px]">
              <Row label="المكلّف">
                {assignee ? (
                  <Link
                    to="/portal/community/$id"
                    params={{ id: assignee.id }}
                    className="flex items-center gap-2 hover:text-primary"
                  >
                    <Avatar name={assignee.fullName} src={assignee.avatar} size={26} />
                    {assignee.fullName}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">مفتوحة للاستلام</span>
                )}
              </Row>
              <Row label="الإدارة">{dir?.department(task.departmentId)?.name ?? "—"}</Row>
              <Row label="اللجنة">{dir?.committee(task.committeeId)?.name ?? "كل الإدارة"}</Row>
              <Row label="أنشأها">{dir?.member(task.createdBy)?.fullName ?? "—"}</Row>
              <Row label="تاريخ الإنشاء">{fullDate(task.createdAt.slice(0, 10))}</Row>
              <Row label="الموعد النهائي">
                <DueIndicator task={task} />
              </Row>
              <Row label="الساعات المقدّرة">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="size-3.5 text-muted-foreground" />
                  {fmt(task.estimatedHours)}
                </span>
              </Row>
              <Row label="النقاط">
                <span className="inline-flex items-center gap-1 text-accent-strong">
                  <Sparkles className="size-3.5" />
                  {fmt(task.awardedPoints ?? task.points)}
                  {task.awardedPoints === null && (
                    <span className="text-[11px] text-muted-foreground">(متوقعة)</span>
                  )}
                </span>
              </Row>
              {task.completedAt && (
                <Row label={task.status === "completed" ? "اعتُمدت في" : "أُغلقت في"}>
                  {fullDate(task.completedAt.slice(0, 10))}
                  {task.status === "completed" && (
                    <span className="ms-1 text-[11px] text-muted-foreground">
                      {submittedOnTime(task) ? "· في الموعد" : "· بعد الموعد"}
                    </span>
                  )}
                </Row>
              )}
            </dl>
          </Panel>

          <Panel title="سجل المهمة" icon={History}>
            <ol className="relative flex flex-col gap-4 ps-5 before:absolute before:inset-y-1 before:start-[5px] before:w-px before:bg-[var(--qp-line-strong)]">
              {[...task.history].reverse().map((e) => (
                <li key={e.id} className="relative">
                  <span
                    className="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-[#eef3f1] bg-primary/70"
                    aria-hidden
                  />
                  <p className="text-[13px] leading-6">
                    <b className="font-medium">{dir?.member(e.actorId)?.fullName ?? "النظام"}</b>{" "}
                    {e.text}
                  </p>
                  <span className="text-[11px] text-muted-foreground" title={dateTime(e.at)}>
                    {relativeTime(e.at)}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
          <div className="qp-well flex items-start gap-2.5 p-3.5 text-xs leading-6 text-muted-foreground">
            <CalendarClock className="mt-0.5 size-4 shrink-0" />
            تصل تذكيرات الموعد قبل يومين من الموعد النهائي، وتُحتسب نقاط الالتزام عند التسليم قبل
            الموعد.
          </div>
        </aside>
      </div>

      {mine && (
        <ProgressDialog
          task={task}
          open={dialog === "progress"}
          onOpenChange={(o) => setDialog(o ? "progress" : null)}
        />
      )}
      {mine && (
        <SubmitDialog
          task={task}
          open={dialog === "submit"}
          onOpenChange={(o) => setDialog(o ? "submit" : null)}
        />
      )}
      {canReview && (
        <ReviewDialog
          task={task}
          assigneeName={assignee?.fullName ?? ""}
          open={dialog === "review"}
          onOpenChange={(o) => setDialog(o ? "review" : null)}
        />
      )}
      {canManage && (
        <TaskFormDialog
          task={task}
          open={dialog === "edit"}
          onOpenChange={(o) => setDialog(o ? "edit" : null)}
        />
      )}
      <ConfirmDialog
        open={dialog === "archive"}
        onOpenChange={(o) => setDialog(o ? "archive" : null)}
        title={task.archived ? "استعادة المهمة؟" : "أرشفة المهمة؟"}
        description={
          task.archived
            ? "ستعود المهمة للظهور في القوائم."
            : "تختفي المهمة من القوائم ولا تُحذف — ويبقى سجلها وساعاتها المعتمدة كما هي."
        }
        confirmLabel={task.archived ? "استعادة" : "أرشفة"}
        loading={archive.isPending}
        onConfirm={() => archive.mutate(undefined, { onSuccess: () => setDialog(null) })}
      />
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-end font-medium">{children}</dd>
    </div>
  );
}

function Comments({ task }: { task: Task }) {
  const { me, rp } = usePerms();
  const { dir } = useDirectory();
  const comments = useTaskComments(task.id);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const add = useAction((b: string) => services.tasks.addComment(task.id, b));
  const del = useAction((id: string) => services.tasks.deleteComment(id), {
    success: "حُذف التعليق",
  });
  const send = () => {
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "");
    setError(null);
    add.mutate(parsed.data, { onSuccess: () => setBody("") });
  };
  return (
    <Panel title={`التعليقات (${fmt(comments.data?.length ?? 0)})`} icon={MessageCircle}>
      {comments.isPending ? (
        <div className="qp-skeleton h-24" />
      ) : (comments.data ?? []).length === 0 ? (
        <p className="pb-2 text-[13px] text-muted-foreground">
          لا تعليقات بعد. اسأل أو شارك تحديثًا.
        </p>
      ) : (
        <ul className="mb-4 flex flex-col gap-3">
          {(comments.data ?? []).map((c) => {
            const author = dir?.member(c.authorId);
            const mineC = c.authorId === me.id;
            return (
              <li key={c.id} className={cn("flex gap-3", mineC && "flex-row-reverse")}>
                <Avatar name={author?.fullName ?? "?"} src={author?.avatar} size={32} />
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5",
                    mineC ? "bg-[var(--qp-teal-soft)]" : "bg-white/70",
                  )}
                >
                  <div className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
                    <b className="font-semibold text-foreground">{author?.fullName}</b>
                    <span>{relativeTime(c.at)}</span>
                    {(mineC || canManageTask(me, rp, task)) && (
                      <button
                        type="button"
                        onClick={() => del.mutate(c.id)}
                        aria-label="حذف التعليق"
                        className="ms-auto rounded p-0.5 hover:text-[var(--qp-danger)]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-line text-[13.5px] leading-7">{c.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <Avatar name={me.fullName} src={me.avatar} size={36} className="hidden sm:inline-grid" />
        <div className="flex-1">
          <label htmlFor={`c-${task.id}`} className="sr-only">
            اكتب تعليقًا
          </label>
          <textarea
            id={`c-${task.id}`}
            rows={2}
            value={body}
            maxLength={1000}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
            }}
            placeholder="اكتب تعليقًا…"
            className="qp-input min-h-[2.9rem]"
            aria-invalid={!!error || undefined}
          />
          {error && <p className="mt-1 text-xs text-[var(--qp-danger)]">{error}</p>}
        </div>
        <PButton
          icon={Send}
          size="icon"
          aria-label="إرسال التعليق"
          loading={add.isPending}
          onClick={send}
        />
      </div>
    </Panel>
  );
}
