import { createFileRoute } from "@tanstack/react-router";
import { AdminRecognitionPage } from "@/components/portal/admin/AdminRecognitionPage";
import { RequirePermission } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/admin/recognition")({
  head: () => ({ meta: [{ title: "إدارة التكريم | لوحة التحكم — قامات" }] }),
  component: () => (
    <RequirePermission section="recognition">
      <AdminRecognitionPage />
    </RequirePermission>
  ),
});
