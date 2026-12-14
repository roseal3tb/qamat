import { createFileRoute } from "@tanstack/react-router";
import { AdminOverviewPage } from "@/components/portal/admin/AdminOverviewPage";
import { RequirePermission } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/admin/")({
  head: () => ({ meta: [{ title: "نظرة عامة | لوحة التحكم — قامات" }] }),
  component: () => (
    <RequirePermission section="overview">
      <AdminOverviewPage />
    </RequirePermission>
  ),
});
