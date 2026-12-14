import { createFileRoute } from "@tanstack/react-router";
import { AdminAnnouncementsPage } from "@/components/portal/admin/AdminAnnouncementsPage";
import { RequirePermission } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/admin/announcements")({
  head: () => ({ meta: [{ title: "الإعلانات | لوحة التحكم — قامات" }] }),
  component: () => (
    <RequirePermission section="announcements">
      <AdminAnnouncementsPage />
    </RequirePermission>
  ),
});
