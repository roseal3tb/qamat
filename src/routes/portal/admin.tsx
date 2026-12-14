import { Outlet, createFileRoute } from "@tanstack/react-router";
import { RequirePermission } from "@/components/portal/guards";

/** لوحة التحكم — كل صفحة فرعية تتحقق من صلاحيتها أيضًا */
export const Route = createFileRoute("/portal/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <RequirePermission permission="admin.access">
      <Outlet />
    </RequirePermission>
  );
}
