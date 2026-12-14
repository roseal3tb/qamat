/* مكونات المهام المشتركة: البطاقة، الصف، مؤشر الموعد، والإجراءات السريعة */
import { Link } from "@tanstack/react-router";
import { CalendarClock, Clock3, Hand, Hourglass, Sparkles, Users } from "lucide-react";
import { daysBetween, dueLabel, shortDate, todayISO } from "@/lib/portal/dates";
import { canClaimTask } from "@/lib/portal/permissions";
import { useAction, type Directory } from "@/lib/portal/queries";
import { effectiveStatus } from "@/lib/portal/rules";
import { services } from "@/lib/portal/services";
import { useMe } from "@/lib/portal/session";
import type { Task } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { Avatar, Chip, Meter, PButton, PriorityBadge, StatusBadge, fmt } from "../ui/kit";

export function DueIndicator({ task, compact }: { task: Task; compact?: boolean | undefined }) {
  const today = todayISO();
  const s = effectiveStatus(task, today);
  const closed = s === "completed" || s === "rejected" || s === "in_review";
  const d = daysBetween(today, task.deadline);
  const tone = closed
    ? "text-muted-foreground"
    : d < 0
      ? "text-[var(--qp-danger)]"
      : d <= 2
        ? "text-accent-strong"
        : "text-muted-foreground";
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-xs", tone)}
      title={`الموعد النهائي: ${shortDate(task.deadline)}`}
    >
      <CalendarClock className="size-3.5 shrink-0" aria-hidden />
      {closed || compact
        ? shortDate(task.deadline)
        : `${dueLabel(task.deadline, today)} · ${shortDate(task.deadline)}`}
    </span>
  );
}

export function TaskCard({
  task,
  dir,
  showAssignee,
}: {
  task: Task;
  dir: Directory | null;
  showAssignee?: boolean | undefined;
}) {
  const s = effectiveStatus(task, todayISO());
  const assignee = dir?.member(task.assigneeId);
  const committee = dir?.committee(task.committeeId);
  const dept = dir?.department(task.departmentId);
  return (
    <Link
      to="/portal/tasks/$id"
      params={{ id: task.id }}
      className="qp-card qp-card-hover qp-density-pad group flex h-full flex-col gap-3 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge status={s} />
        {task.priority === "urgent" || task.priority === "high" ? (
          <PriorityBadge priority={task.priority} />
        ) : null}
        {task.assigneeId === null && (
          <Chip tone="teal" icon={Users}>{`مفتوحة · ${fmt(task.seats ?? 0)} مقاعد`}</Chip>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-7 transition-colors group-hover:text-primary">
          {task.title}
        </h3>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {committee?.name ?? dept?.name ?? ""}
        </p>
      </div>
      {task.assigneeId && s !== "completed" && s !== "rejected" && (
        <div className="flex items-center gap-2.5">
          <Meter value={task.progress} className="flex-1" label={`التقدم ${task.progress}%`} />
          <span className="text-[11px] tabular-nums text-muted-foreground">{task.progress}%</span>
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--qp-line)] pt-3">
        <DueIndicator task={task} />
        <span className="inline-flex items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1" title="الساعات">
            <Clock3 className="size-3.5" aria-hidden />
            {fmt(task.approvedHours ?? task.estimatedHours)}
          </span>
          <span className="inline-flex items-center gap-1 text-accent-strong" title="النقاط">
            <Sparkles className="size-3.5" aria-hidden />
            {fmt(task.awardedPoints ?? task.points)}
          </span>
        </span>
      </div>
      {showAssignee && assignee && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Avatar name={assignee.fullName} src={assignee.avatar} size={22} />
          {assignee.fullName}
        </div>
      )}
    </Link>
  );
}

/** صف مختصر — للقوائم في الرئيسية والجداول على الجوال */
export function TaskRow({
  task,
  dir,
  showAssignee,
}: {
  task: Task;
  dir: Directory | null;
  showAssignee?: boolean | undefined;
}) {
  const s = effectiveStatus(task, todayISO());
  const assignee = dir?.member(task.assigneeId);
  return (
    <Link
      to="/portal/tasks/$id"
      params={{ id: task.id }}
      className="group flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-white/70"
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          s === "overdue"
            ? "bg-[var(--qp-danger-soft)] text-[var(--qp-danger)]"
            : "bg-[var(--qp-teal-soft)] text-primary",
        )}
        aria-hidden
      >
        {s === "overdue" ? (
          <Hourglass className="size-[18px]" />
        ) : (
          <CalendarClock className="size-[18px]" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[13.5px] font-medium group-hover:text-primary">
          {task.title}
        </b>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <DueIndicator task={task} />
          {showAssignee && assignee && (
            <span className="text-xs text-muted-foreground">{assignee.fullName}</span>
          )}
        </span>
      </span>
      <StatusBadge status={s} className="hidden sm:inline-flex" />
    </Link>
  );
}

export function ClaimButton({
  task,
  onClaimed,
}: {
  task: Task;
  onClaimed?: ((id: string) => void) | undefined;
}) {
  const me = useMe();
  const claim = useAction((id: string) => services.tasks.claim(id), {
    success: "استلمت المهمة — بالتوفيق!",
  });
  const can = canClaimTask(me, task, todayISO());
  return (
    <PButton
      size="sm"
      icon={Hand}
      disabled={!can}
      loading={claim.isPending}
      onClick={(e) => {
        e.preventDefault();
        claim.mutate(task.id, { onSuccess: (id) => onClaimed?.(id) });
      }}
    >
      استلام المهمة
    </PButton>
  );
}
