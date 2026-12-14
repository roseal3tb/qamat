/* إدارة المهام — كل المهام في النطاق: إنشاء، تعديل، إسناد، مراجعة، أرشفة، وسجل */
import { Link } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  PencilLine,
  Plus,
} from "lucide-react";
import { useMemo, useState } from "react";
import { PRIORITY_LABEL, STATUS_LABEL } from "@/lib/portal/constants";
import { todayISO } from "@/lib/portal/dates";
import { canManageTask, canReviewTask } from "@/lib/portal/permissions";
import { useAction, useDirectory, useTasks } from "@/lib/portal/queries";
import { effectiveStatus } from "@/lib/portal/rules";
import { services } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import type { EffectiveStatus, Task } from "@/lib/portal/types";
import { ReviewDialog } from "../tasks/TaskDialogs";
import { TaskFormDialog } from "../tasks/TaskFormDialog";
import { DueIndicator } from "../tasks/shared";
import { ConfirmDialog } from "../ui/dialog";
import {
  Avatar,
  Card,
  EmptyState,
  ErrorState,
  Meter,
  PButton,
  Pagination,
  PriorityBadge,
  SearchField,
  Segmented,
  Select,
  Skeleton,
  StatusBadge,
  fmt,
  usePaged,
} from "../ui/kit";
import { AdminHeader, ExportMenu, ResponsiveTable } from "./shared";

type Tab = "all" | "review" | "overdue" | "open" | "archived";

export function AdminTasksPage() {
  const { me, rp, can } = usePerms();
  const { dir } = useDirectory();
  const q = useTasks({ scope: "managed", includeArchived: true });
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("all");
  const [committee, setCommittee] = useState("all");
  const [status, setStatus] = useState<EffectiveStatus | "all">("all");
  const [create, setCreate] = useState(false);
  const [edit, setEdit] = useState<Task | null>(null);
  const [review, setReview] = useState<Task | null>(null);
  const [archive, setArchive] = useState<Task | null>(null);
  const today = todayISO();
  const all = useMemo(() => q.data ?? [], [q.data]);

  const counts = useMemo(
    () => ({
      all: all.filter((t) => !t.archived && t.assigneeId).length,
      review: all.filter((t) => !t.archived && t.status === "in_review").length,
      overdue: all.filter((t) => !t.archived && effectiveStatus(t, today) === "overdue").length,
      open: all.filter((t) => !t.archived && !t.assigneeId && (t.seats ?? 0) > 0).length,
      archived: all.filter((t) => t.archived).length,
    }),
    [all, today],
  );

  const rows = useMemo(
    () =>
      all
        .filter((t) => {
          if (tab === "archived") return t.archived;
          if (t.archived) return false;
          if (tab === "open") return !t.assigneeId;
          if (!t.assigneeId) return false;
          if (tab === "review") return t.status === "in_review";
          if (tab === "overdue") return effectiveStatus(t, today) === "overdue";
          return true;
        })
        .filter((t) => {
          const s = search.trim();
          return (
            !s || t.title.includes(s) || (dir?.member(t.assigneeId)?.fullName.includes(s) ?? false)
          );
        })
        .filter((t) => dept === "all" || t.departmentId === dept)
        .filter((t) => committee === "all" || t.committeeId === committee)
        .filter((t) => status === "all" || effectiveStatus(t, today) === status)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [all, tab, search, dept, committee, status, today, dir],
  );
  const paged = usePaged(rows, 15, `${tab}|${search}|${dept}|${committee}|${status}`);
  const committees = (dir?.committees ?? []).filter(
    (c) => dept === "all" || c.departmentId === dept,
  );

  return (
    <div>
      <AdminHeader
        title="إدارة المهام"
        subtitle="إنشاء المهام وإسنادها لأفراد أو للإدارة، ومراجعة التسليمات واعتماد الساعات."
        actions={
          <>
            <ExportMenu entity="tasks" />
            {can("tasks.create") && (
              <PButton icon={Plus} onClick={() => setCreate(true)}>
                مهمة جديدة
              </PButton>
            )}
          </>
        }
      />
      <Segmented
        id="admin-tasks"
        label="القسم"
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: "all", label: "المسندة", count: counts.all },
          { value: "review", label: "بانتظار المراجعة", count: counts.review },
          { value: "overdue", label: "المتأخرة", count: counts.overdue },
          { value: "open", label: "المفتوحة", count: counts.open },
          { value: "archived", label: "المؤرشفة", count: counts.archived },
        ]}
      />
      <Card className="mb-5 grid grid-cols-2 gap-2.5 p-3 sm:p-3.5 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="عنوان المهمة أو اسم العضو"
          className="col-span-2 lg:col-span-1"
        />
        <Select
          label="الإدارة"
          value={dept}
          onChange={(v) => {
            setDept(v);
            setCommittee("all");
          }}
          options={[
            { value: "all", label: "كل الإدارات" },
            ...(dir?.departments ?? []).map((d) => ({ value: d.id, label: d.name })),
          ]}
        />
        <Select
          label="اللجنة"
          value={committee}
          onChange={setCommittee}
          options={[
            { value: "all", label: "كل اللجان" },
            ...committees.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <Select
          label="الحالة"
          value={status}
          onChange={(v) => setStatus(v as EffectiveStatus | "all")}
          options={[
            { value: "all", label: "كل الحالات" },
            ...(Object.keys(STATUS_LABEL) as EffectiveStatus[]).map((s) => ({
              value: s,
              label: STATUS_LABEL[s],
            })),
          ]}
        />
      </Card>

      {q.isError ? (
        <ErrorState onRetry={() => void q.refetch()} />
      ) : q.isPending || !dir ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <ResponsiveTable
            caption="المهام"
            rows={paged.slice}
            rowKey={(t) => t.id}
            empty={
              <Card className="p-2">
                <EmptyState icon={ClipboardList} title="لا مهام مطابقة" />
              </Card>
            }
            mobileTitle={(t) => (
              <Link to="/portal/tasks/$id" params={{ id: t.id }} className="block">
                <b className="text-[14px]">{t.title}</b>
                <span className="mt-1 block">
                  <StatusBadge status={effectiveStatus(t, today)} />
                </span>
              </Link>
            )}
            cols={[
              {
                key: "title",
                label: "المهمة",
                desktopOnly: true,
                render: (t) => (
                  <Link
                    to="/portal/tasks/$id"
                    params={{ id: t.id }}
                    className="block max-w-[18rem] hover:text-primary"
                  >
                    <b className="block truncate font-medium">{t.title}</b>
                    <span className="block truncate text-[11.5px] text-muted-foreground">
                      {dir.committee(t.committeeId)?.name ?? dir.department(t.departmentId)?.name}
                    </span>
                  </Link>
                ),
              },
              {
                key: "assignee",
                label: "المكلّف",
                render: (t) => {
                  const m = dir.member(t.assigneeId);
                  return m ? (
                    <span className="inline-flex items-center gap-2">
                      <Avatar name={m.fullName} src={m.avatar} size={24} />
                      <span className="truncate">{m.fullName}</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      مفتوحة · {fmt(t.seats ?? 0)} مقاعد
                    </span>
                  );
                },
              },
              {
                key: "status",
                label: "الحالة",
                desktopOnly: true,
                render: (t) => <StatusBadge status={effectiveStatus(t, today)} />,
              },
              {
                key: "priority",
                label: "الأولوية",
                render: (t) =>
                  t.priority === "medium" || t.priority === "low" ? (
                    <span className="text-xs">{PRIORITY_LABEL[t.priority]}</span>
                  ) : (
                    <PriorityBadge priority={t.priority} />
                  ),
              },
              { key: "due", label: "الموعد", render: (t) => <DueIndicator task={t} compact /> },
              {
                key: "progress",
                label: "التقدم",
                render: (t) => (
                  <span className="flex items-center gap-2">
                    <Meter value={t.progress} className="w-16" />
                    <span className="text-xs tabular-nums">{t.progress}%</span>
                  </span>
                ),
              },
              {
                key: "hours",
                label: "الساعات",
                render: (t) => (
                  <span className="text-xs tabular-nums">
                    {t.approvedHours !== null
                      ? `${fmt(t.approvedHours)} معتمدة`
                      : `${fmt(t.estimatedHours)} مقدّرة`}
                  </span>
                ),
              },
            ]}
            actions={(t) => (
              <div className="inline-flex gap-1">
                {t.status === "in_review" && canReviewTask(me, rp, t) && (
                  <PButton size="sm" icon={ClipboardCheck} onClick={() => setReview(t)}>
                    مراجعة
                  </PButton>
                )}
                {canManageTask(me, rp, t) &&
                  !t.archived &&
                  t.status !== "completed" &&
                  t.status !== "rejected" && (
                    <PButton
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`تعديل ${t.title}`}
                      onClick={() => setEdit(t)}
                    >
                      <PencilLine className="size-4" />
                    </PButton>
                  )}
                {canManageTask(me, rp, t) && (
                  <PButton
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.archived ? "استعادة" : "أرشفة"}
                    onClick={() => setArchive(t)}
                  >
                    {t.archived ? (
                      <ArchiveRestore className="size-4" />
                    ) : (
                      <Archive className="size-4" />
                    )}
                  </PButton>
                )}
                <Link
                  to="/portal/tasks/$id"
                  params={{ id: t.id }}
                  aria-label="فتح المهمة وسجلها"
                  className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-[var(--qp-teal-soft)] hover:text-primary"
                >
                  <ExternalLink className="size-4" />
                </Link>
              </div>
            )}
          />
          <Pagination
            page={paged.page}
            pages={paged.pages}
            onChange={paged.setPage}
            total={rows.length}
          />
        </>
      )}

      <TaskFormDialog open={create} onOpenChange={setCreate} />
      {edit && <TaskFormDialog task={edit} open onOpenChange={(o) => !o && setEdit(null)} />}
      {review && (
        <ReviewDialog
          task={review}
          assigneeName={dir?.member(review.assigneeId)?.fullName ?? ""}
          open
          onOpenChange={(o) => !o && setReview(null)}
        />
      )}
      <ArchiveTask task={archive} onClose={() => setArchive(null)} />
    </div>
  );
}

function ArchiveTask({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const restore = !!task?.archived;
  const act = useAction((t: Task) => services.tasks.setArchived(t.id, !restore), {
    success: restore ? "استُعيدت المهمة" : "أُرشفت المهمة",
  });
  return (
    <ConfirmDialog
      open={!!task}
      onOpenChange={(o) => !o && onClose()}
      title={restore ? "استعادة المهمة؟" : "أرشفة المهمة؟"}
      description={
        task
          ? `«${task.title}» — ${restore ? "تعود للقوائم." : "تختفي من القوائم، وتبقى ساعاتها المعتمدة وسجلها."}`
          : undefined
      }
      confirmLabel={restore ? "استعادة" : "أرشفة"}
      loading={act.isPending}
      onConfirm={() => task && act.mutate(task, { onSuccess: onClose })}
    />
  );
}
