import { createFileRoute } from "@tanstack/react-router";
import { AdminTasksPage } from "@/components/portal/admin/AdminTasksPage";
import { RequirePermission } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/admin/tasks")({
  head: () => ({ meta: [{ title: "إدارة المهام | لوحة التحكم — قامات" }] }),
  component: () => (
    <RequirePermission section="tasks">
      <AdminTasksPage />
    </RequirePermission>
  ),
});
