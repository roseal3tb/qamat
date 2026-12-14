import {
  AlarmClock,
  Award,
  CheckCircle2,
  ClipboardPlus,
  Inbox,
  Megaphone,
  MessageCircle,
  PenLine,
  ShieldAlert,
  TrendingUp,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { NotificationType } from "@/lib/portal/types";

const MAP: Record<NotificationType, { icon: LucideIcon; color: string }> = {
  task_assigned: { icon: ClipboardPlus, color: "#19474c" },
  task_submitted: { icon: Inbox, color: "#3f6a8a" },
  deadline: { icon: AlarmClock, color: "#b94a48" },
  task_approved: { icon: CheckCircle2, color: "#2f7a5f" },
  task_rejected: { icon: XCircle, color: "#5b6d6b" },
  changes_requested: { icon: PenLine, color: "#1b264a" },
  comment: { icon: MessageCircle, color: "#4a5f8c" },
  announcement: { icon: Megaphone, color: "#8a7150" },
  recognition: { icon: Award, color: "#a88d68" },
  rank_up: { icon: TrendingUp, color: "#19474c" },
  admin: { icon: ShieldAlert, color: "#1b264a" },
};

export function NotificationIcon({
  type,
  size = 36,
}: {
  type: NotificationType;
  size?: number | undefined;
}) {
  const { icon: Icon, color } = MAP[type];
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl"
      style={{
        width: size,
        height: size,
        color,
        background: `color-mix(in srgb, ${color} 11%, transparent)`,
      }}
      aria-hidden
    >
      <Icon className="size-[18px]" />
    </span>
  );
}
