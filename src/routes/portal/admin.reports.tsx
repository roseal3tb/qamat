import { createFileRoute } from "@tanstack/react-router";
import { AdminReportsPage } from "@/components/portal/admin/AdminReportsPage";
import { RequirePermission } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/admin/reports")({
  head: () => ({ meta: [{ title: "التقارير | لوحة التحكم — قامات" }] }),
  component: () => (
    <RequirePermission section="reports">
      <AdminReportsPage />
    </RequirePermission>
  ),
});
