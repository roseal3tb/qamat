import { createFileRoute } from "@tanstack/react-router";
import { AdminMembersPage } from "@/components/portal/admin/AdminMembersPage";
import { RequirePermission } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/admin/members")({
  head: () => ({ meta: [{ title: "الأعضاء | لوحة التحكم — قامات" }] }),
  component: () => (
    <RequirePermission section="members">
      <AdminMembersPage />
    </RequirePermission>
  ),
});
