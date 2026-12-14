import { createFileRoute } from "@tanstack/react-router";
import { NotificationsPage } from "@/components/portal/notifications/NotificationsPage";

export const Route = createFileRoute("/portal/notifications")({
  head: () => ({ meta: [{ title: "الإشعارات | بوابة أعضاء قامات" }] }),
  component: NotificationsPage,
});
