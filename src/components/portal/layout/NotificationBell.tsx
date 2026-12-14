import { Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { relativeTime } from "@/lib/portal/dates";
import { useAction, useNotifications } from "@/lib/portal/queries";
import { services } from "@/lib/portal/services";
import { cn } from "@/lib/utils";
import { NotificationIcon } from "../notifications/NotificationIcon";

export function NotificationBell({ tone = "light" }: { tone?: "light" | "dark" | undefined }) {
  const { data } = useNotifications();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const markAll = useAction(() => services.notifications.markRead("all"));
  const list = (data ?? []).slice(0, 8);
  const unread = (data ?? []).filter((n) => !n.readAt).length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "relative grid size-10 place-items-center rounded-full border transition-colors",
          tone === "dark"
            ? "border-white/15 text-[#f2ede2] hover:bg-white/10"
            : "border-[var(--qp-line-strong)] bg-white/60 text-foreground hover:bg-white",
        )}
        aria-label={unread ? `الإشعارات (${unread} غير مقروءة)` : "الإشعارات"}
      >
        <Bell className="size-[18px]" />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[10.5px] font-bold leading-5 text-accent-foreground ring-2 ring-[#dde5e1]"
            >
              {unread > 99 ? "99+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </PopoverTrigger>
      <PopoverContent
        dir="rtl"
        align="end"
        sideOffset={10}
        className="w-[min(92vw,380px)] rounded-2xl border-[var(--qp-line)] bg-[#f6f9f7] p-0 shadow-[0_24px_60px_rgba(17,51,53,0.18)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--qp-line)] px-4 py-3">
          <b className="text-sm">الإشعارات</b>
          {unread > 0 && (
            <button
              type="button"
              onClick={() => markAll.mutate(undefined)}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-strong hover:underline"
            >
              <CheckCheck className="size-3.5" /> تعليم الكل كمقروء
            </button>
          )}
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-1.5">
          {list.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-muted-foreground">
              لا توجد إشعارات بعد
            </li>
          )}
          {list.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  if (!n.readAt) void services.notifications.markRead([n.id]);
                  setOpen(false);
                  if (n.link) void navigate({ href: n.link });
                }}
                className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start transition-colors hover:bg-white"
              >
                <NotificationIcon type={n.type} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <b
                      className={cn(
                        "truncate text-[13px]",
                        !n.readAt ? "text-foreground" : "font-medium text-muted-foreground",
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
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {n.body}
                    </span>
                  )}
                  <span className="mt-0.5 block text-[11px] text-muted-foreground/80">
                    {relativeTime(n.createdAt)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-[var(--qp-line)] p-2">
          <Link
            to="/portal/notifications"
            onClick={() => setOpen(false)}
            className="block rounded-xl py-2 text-center text-[13px] font-medium text-primary hover:bg-white"
          >
            عرض كل الإشعارات
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
