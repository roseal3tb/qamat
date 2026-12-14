import { createFileRoute } from "@tanstack/react-router";
import { AdminDepartmentsPage } from "@/components/portal/admin/AdminDepartmentsPage";
import { RequirePermission } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/admin/departments")({
  head: () => ({ meta: [{ title: "الإدارات واللجان | لوحة التحكم — قامات" }] }),
  component: () => (
    <RequirePermission section="departments">
      <AdminDepartmentsPage />
    </RequirePermission>
  ),
});
