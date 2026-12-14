/* مركز الإشعارات — تصفية، قراءة، حذف، وروابط مباشرة */
import { useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { BellOff, CheckCheck, Settings, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { NOTIFICATION_LABEL, NOTIFICATION_TYPES } from "@/lib/portal/constants";
import { dateTime, relativeTime } from "@/lib/portal/dates";
import { useAction, useNotifications } from "@/lib/portal/queries";
import { services } from "@/lib/portal/services";
import type { NotificationType } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "../ui/dialog";
import {
  Card,
  EmptyState,
  ErrorState,
  PButton,
  PageHeader,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  fmt,
  usePaged,
} from "../ui/kit";
import { NotificationIcon } from "./NotificationIcon";

export function NotificationsPage() {
  const q = useNotifications();
  const navigate = useNavigate();
  const [state, setState] = useState<"all" | "unread">("all");
  const [type, setType] = useState<NotificationType | "all">("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const markAll = useAction(() => services.notifications.markRead("all"), {
    success: "عُلّمت كل الإشعارات كمقروءة",
  });
  const mark = useAction((ids: string[]) => services.notifications.markRead(ids));
  const remove = useAction((ids: string[]) => services.notifications.remove(ids), {
    success: "حُذف",
  });

  const all = useMemo(() => q.data ?? [], [q.data]);
  const unread = all.filter((n) => !n.readAt).length;
  const list = useMemo(
    () => all.filter((n) => (state === "all" || !n.readAt) && (type === "all" || n.type === type)),
    [all, state, type],
  );
  const paged = usePaged(list, 15, `${state}|${type}`);
  const pageIds = paged.slice.map((n) => n.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));

  return (
    <div>
      <PageHeader
        title="الإشعارات"
        subtitle="كل ما يخصك: المهام والمراجعات والإعلانات والتكريم."
        actions={
          <>
            <PButton
              variant="secondary"
              icon={Settings}
              onClick={() =>
                void navigate({ to: "/portal/settings", search: { tab: "notifications" } })
              }
            >
              التفضيلات
            </PButton>
            <PButton
              icon={CheckCheck}
              disabled={!unread}
              loading={markAll.isPending}
              onClick={() => markAll.mutate(undefined)}
            >
              تعليم الكل كمقروء
            </PButton>
          </>
        }
      />
      <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 p-3">
        <Segmented
          id="notes-state"
          label="الحالة"
          value={state}
          onChange={setState}
          options={[
            { value: "all", label: "الكل", count: all.length },
            { value: "unread", label: "غير المقروءة", count: unread },
          ]}
        />
        <Select
          label="النوع"
          value={type}
          onChange={(v) => setType(v as NotificationType | "all")}
          className="w-full sm:w-56"
          options={[
            { value: "all", label: "كل الأنواع" },
            ...NOTIFICATION_TYPES.map((t) => ({ value: t, label: NOTIFICATION_LABEL[t] })),
          ]}
        />
      </Card>

      {q.isError ? (
        <ErrorState onRetry={() => void q.refetch()} />
      ) : q.isPending ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <Card className="p-2">
          <EmptyState
            icon={BellOff}
            title={state === "unread" ? "لا إشعارات غير مقروءة" : "لا إشعارات"}
            description="ستصلك هنا تحديثات مهامك ومراجعاتها والإعلانات."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--qp-line)] px-4 py-2.5">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                className="size-4 accent-[var(--qp-teal)]"
                checked={allSelected}
                onChange={() =>
                  setSelected(
                    allSelected
                      ? selected.filter((id) => !pageIds.includes(id))
                      : [...new Set([...selected, ...pageIds])],
                  )
                }
              />
              تحديد الصفحة
            </label>
            {selected.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{fmt(selected.length)} محدد</span>
                <PButton
                  size="sm"
                  variant="secondary"
                  icon={CheckCheck}
                  onClick={() => mark.mutate(selected, { onSuccess: () => setSelected([]) })}
                >
                  مقروء
                </PButton>
                <PButton size="sm" variant="ghost" icon={Trash2} onClick={() => setConfirm(true)}>
                  حذف
                </PButton>
              </div>
            )}
          </div>
          <ul>
            <AnimatePresence initial={false}>
              {paged.slice.map((n) => (
                <motion.li
                  key={n.id}
                  layout
                  exit={{ opacity: 0, height: 0 }}
                  className={cn(
                    "flex items-start gap-3 border-b border-[var(--qp-line)] px-4 py-3.5 last:border-0",
                    !n.readAt && "bg-[rgba(168,141,104,0.06)]",
                  )}
                >
                  <input
                    type="checkbox"
                    aria-label={`تحديد: ${n.title}`}
                    className="mt-3 size-4 shrink-0 accent-[var(--qp-teal)]"
                    checked={selected.includes(n.id)}
                    onChange={() =>
                      setSelected(
                        selected.includes(n.id)
                          ? selected.filter((x) => x !== n.id)
                          : [...selected, n.id],
                      )
                    }
                  />
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-start gap-3 text-start"
                    onClick={() => {
                      if (!n.readAt) mark.mutate([n.id]);
                      if (n.link) void navigate({ href: n.link });
                    }}
                  >
                    <NotificationIcon type={n.type} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <b
                          className={cn(
                            "truncate text-[13.5px]",
                            n.readAt && "font-medium text-muted-foreground",
                          )}
                        >
                          {n.title}
                        </b>
                        {!n.readAt && (
                          <span
                            className="size-2 shrink-0 rounded-full bg-accent"
                            aria-label="غير مقروء"
                          />
                        )}
                      </span>
                      {n.body && (
                        <span className="mt-0.5 line-clamp-2 block text-[13px] leading-6 text-muted-foreground">
                          {n.body}
                        </span>
                      )}
                      <span
                        className="mt-1 block text-[11px] text-muted-foreground"
                        title={dateTime(n.createdAt)}
                      >
                        {NOTIFICATION_LABEL[n.type]} · {relativeTime(n.createdAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="حذف الإشعار"
                    onClick={() => remove.mutate([n.id])}
                    className="mt-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-[var(--qp-danger-soft)] hover:text-[var(--qp-danger)]"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </Card>
      )}
      <Pagination
        page={paged.page}
        pages={paged.pages}
        onChange={paged.setPage}
        total={list.length}
      />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`حذف ${fmt(selected.length)} إشعار؟`}
        description="لا يمكن التراجع عن الحذف."
        tone="danger"
        confirmLabel="حذف"
        loading={remove.isPending}
        onConfirm={() =>
          remove.mutate(selected, {
            onSuccess: () => {
              setSelected([]);
              setConfirm(false);
            },
          })
        }
      />
    </div>
  );
}
