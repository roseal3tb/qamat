/* المهام — مهامي · المتاحة للاستلام · للمراجعة · مهام الفريق (قائمة/كانبان) */
import { useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Columns3,
  Hand,
  Inbox,
  LayoutList,
  ListChecks,
  Plus,
  SearchX,
  UsersRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  KANBAN_COLUMNS,
  PAGE_SIZE,
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  STATUS_LABEL,
} from "@/lib/portal/constants";
import { todayISO } from "@/lib/portal/dates";
import { useDirectory, useTasks } from "@/lib/portal/queries";
import { effectiveStatus } from "@/lib/portal/rules";
import { usePerms } from "@/lib/portal/session";
import type { EffectiveStatus, Priority, Task } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import {
  Card,
  EmptyState,
  ErrorState,
  PButton,
  PageHeader,
  Pagination,
  SearchField,
  Segmented,
  Select,
  Skeleton,
  StatusBadge,
  fmt,
  itemVariants,
  listVariants,
  usePaged,
} from "../ui/kit";
import { ClaimButton, TaskCard } from "./shared";
import { TaskFormDialog } from "./TaskFormDialog";

export type TasksTab = "mine" | "open" | "review" | "managed";
type Sort = "deadline" | "priority" | "newest" | "progress";

export function TasksPage({ tab, view }: { tab: TasksTab; view: "list" | "board" }) {
  const { can } = usePerms();
  const navigate = useNavigate();
  const { dir } = useDirectory();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<EffectiveStatus | "all">("all");
  const [priority, setPriority] = useState<Priority | "all">("all");
  const [dept, setDept] = useState("all");
  const [sort, setSort] = useState<Sort>("deadline");
  const [createOpen, setCreateOpen] = useState(false);
  const canReview = can("tasks.review");
  const canManage = can("tasks.manage") || canReview;
  const effectiveTab: TasksTab =
    (tab === "review" && !canReview) || (tab === "managed" && !canManage) ? "mine" : tab;

  const mine = useTasks({ scope: "mine" });
  const open = useTasks({ scope: "open" });
  const review = useTasks({ scope: "review" }, canReview);
  const managed = useTasks({ scope: "managed" }, canManage && effectiveTab === "managed");
  const source = { mine, open, review, managed }[effectiveTab];
  const today = todayISO();

  const filtered = useMemo(() => {
    const rows = (source.data ?? []).filter((t) => {
      if (q.trim() && !t.title.includes(q.trim()) && !t.description.includes(q.trim()))
        return false;
      if (status !== "all" && effectiveStatus(t, today) !== status) return false;
      if (priority !== "all" && t.priority !== priority) return false;
      if (dept !== "all" && t.departmentId !== dept) return false;
      return true;
    });
    const by: Record<Sort, (a: Task, b: Task) => number> = {
      deadline: (a, b) => a.deadline.localeCompare(b.deadline),
      priority: (a, b) =>
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        a.deadline.localeCompare(b.deadline),
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
      progress: (a, b) => b.progress - a.progress,
    };
    // المغلقة في الأسفل دائمًا (عند الترتيب بالموعد)
    return rows.sort((a, b) => {
      if (sort === "deadline") {
        const ca = a.status === "completed" || a.status === "rejected";
        const cb = b.status === "completed" || b.status === "rejected";
        if (ca !== cb) return ca ? 1 : -1;
        if (ca && cb) return (b.completedAt ?? "").localeCompare(a.completedAt ?? "");
      }
      return by[sort](a, b);
    });
  }, [source.data, q, status, priority, dept, sort, today]);

  const paged = usePaged(
    filtered,
    PAGE_SIZE,
    `${effectiveTab}|${q}|${status}|${priority}|${dept}|${sort}`,
  );
  const setTab = (t: TasksTab) =>
    void navigate({ to: "/portal/tasks", search: { tab: t, view }, replace: true });
  const setView = (v: "list" | "board") =>
    void navigate({ to: "/portal/tasks", search: { tab: effectiveTab, view: v }, replace: true });
  const showAssignee = effectiveTab === "review" || effectiveTab === "managed";
  const boardAllowed = effectiveTab !== "open";

  const tabs = [
    {
      value: "mine" as const,
      label: "مهامي",
      icon: ListChecks,
      count: mine.data?.filter((t) => !["completed", "rejected"].includes(t.status)).length,
    },
    { value: "open" as const, label: "متاحة للاستلام", icon: Hand, count: open.data?.length },
    ...(canReview
      ? [{ value: "review" as const, label: "للمراجعة", icon: Inbox, count: review.data?.length }]
      : []),
    ...(canManage ? [{ value: "managed" as const, label: "مهام الفريق", icon: UsersRound }] : []),
  ];

  return (
    <div>
      <PageHeader
        title="المهام"
        subtitle="تقدّم العمل يحدّثه العضو بنفسه، والساعات تُعتمد عند المراجعة — والاثنان منفصلان."
        actions={
          can("tasks.create") && (
            <PButton icon={Plus} onClick={() => setCreateOpen(true)}>
              مهمة جديدة
            </PButton>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          id="tasks-tab"
          label="نوع المهام"
          value={effectiveTab}
          onChange={setTab}
          options={tabs}
        />
        {boardAllowed && (
          <Segmented
            id="tasks-view"
            label="طريقة العرض"
            value={view}
            onChange={setView}
            options={[
              { value: "list", label: "قائمة", icon: LayoutList },
              { value: "board", label: "كانبان", icon: Columns3 },
            ]}
          />
        )}
      </div>

      <Card className="mb-5 grid grid-cols-2 gap-2.5 p-3 sm:p-3.5 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="ابحث في العنوان أو الوصف"
          className="col-span-2 md:col-span-1"
        />
        <Select
          label="الحالة"
          value={status}
          onChange={(v) => setStatus(v as EffectiveStatus | "all")}
          options={[
            { value: "all", label: "كل الحالات" },
            ...KANBAN_COLUMNS.concat("rejected").map((s) => ({ value: s, label: STATUS_LABEL[s] })),
          ]}
        />
        <Select
          label="الأولوية"
          value={priority}
          onChange={(v) => setPriority(v as Priority | "all")}
          options={[
            { value: "all", label: "كل الأولويات" },
            ...(["urgent", "high", "medium", "low"] as const).map((p) => ({
              value: p,
              label: PRIORITY_LABEL[p],
            })),
          ]}
        />
        <Select
          label="الترتيب"
          value={sort}
          onChange={(v) => setSort(v as Sort)}
          options={[
            { value: "deadline", label: "الأقرب موعدًا" },
            { value: "priority", label: "الأعلى أولوية" },
            { value: "newest", label: "الأحدث" },
            { value: "progress", label: "الأكثر تقدمًا" },
          ]}
        />
        {showAssignee && (dir?.departments.length ?? 0) > 1 && (
          <Select
            label="الإدارة"
            value={dept}
            onChange={setDept}
            options={[
              { value: "all", label: "كل الإدارات" },
              ...(dir?.departments ?? []).map((d) => ({ value: d.id, label: d.name })),
            ]}
          />
        )}
      </Card>

      {source.isError ? (
        <ErrorState onRetry={() => void source.refetch()} />
      ) : source.isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-2">
          {(source.data ?? []).length === 0 ? (
            <EmptyState
              icon={
                effectiveTab === "review" ? Inbox : effectiveTab === "open" ? Hand : ClipboardList
              }
              title={
                effectiveTab === "review"
                  ? "لا تسليمات بانتظار مراجعتك"
                  : effectiveTab === "open"
                    ? "لا مهام مفتوحة للاستلام الآن"
                    : effectiveTab === "managed"
                      ? "لا مهام في نطاقك بعد"
                      : "لا مهام مسندة إليك"
              }
              description={
                effectiveTab === "mine"
                  ? "ستظهر هنا المهام التي يسندها لك قادة لجنتك وإدارتك، ويمكنك استلام المهام المفتوحة."
                  : undefined
              }
              action={
                effectiveTab === "mine" ? (
                  <PButton variant="secondary" size="sm" icon={Hand} onClick={() => setTab("open")}>
                    المهام المتاحة
                  </PButton>
                ) : undefined
              }
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title="لا نتائج مطابقة"
              description="جرّب تغيير البحث أو المرشحات."
            />
          )}
        </Card>
      ) : view === "board" && boardAllowed ? (
        <Board tasks={filtered} dir={dir} showAssignee={showAssignee} />
      ) : (
        <>
          <motion.ul
            variants={listVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {paged.slice.map((t) => (
              <motion.li key={t.id} variants={itemVariants} className="flex flex-col">
                <TaskCard task={t} dir={dir} showAssignee={showAssignee} />
                {effectiveTab === "open" && (
                  <div className="-mt-2 flex justify-end px-4 pb-1">
                    <ClaimButton
                      task={t}
                      onClaimed={(id) => void navigate({ to: "/portal/tasks/$id", params: { id } })}
                    />
                  </div>
                )}
              </motion.li>
            ))}
          </motion.ul>
          <Pagination
            page={paged.page}
            pages={paged.pages}
            onChange={paged.setPage}
            total={filtered.length}
          />
        </>
      )}

      <TaskFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}

function Board({
  tasks,
  dir,
  showAssignee,
}: {
  tasks: Task[];
  dir: ReturnType<typeof useDirectory>["dir"];
  showAssignee: boolean;
}) {
  const today = todayISO();
  const cols = KANBAN_COLUMNS.map((s) => ({
    status: s,
    items: tasks.filter((t) => effectiveStatus(t, today) === s),
  }));
  return (
    <div className="qp-scroll-x -mx-4 px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <div className="qp-kanban" role="list" aria-label="لوحة كانبان">
        {cols.map((c) => (
          <section
            key={c.status}
            role="listitem"
            aria-label={STATUS_LABEL[c.status]}
            className="flex min-h-40 flex-col rounded-[1.35rem] border border-[var(--qp-line)] bg-white/35 p-2.5"
          >
            <header className="mb-2.5 flex items-center justify-between px-1.5 pt-1">
              <StatusBadge status={c.status} />
              <span className="text-xs tabular-nums text-muted-foreground">
                {fmt(c.items.length)}
              </span>
            </header>
            <div
              className={cn(
                "flex flex-1 flex-col gap-2.5",
                c.items.length === 0 && "items-center justify-center",
              )}
            >
              {c.items.length === 0 && (
                <span className="py-6 text-xs text-muted-foreground">لا شيء هنا</span>
              )}
              {c.items.slice(0, 30).map((t) => (
                <div key={t.id}>
                  <TaskCard task={t} dir={dir} showAssignee={showAssignee} />
                </div>
              ))}
              {c.items.length > 30 && (
                <span className="py-2 text-center text-xs text-muted-foreground">
                  و{fmt(c.items.length - 30)} أخرى — استخدم المرشحات
                </span>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
