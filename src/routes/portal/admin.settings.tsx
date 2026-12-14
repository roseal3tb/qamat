import { createFileRoute } from "@tanstack/react-router";
import {
  AdminSettingsPage,
  type AdminSettingsTab,
} from "@/components/portal/admin/AdminSettingsPage";
import { RequirePermission } from "@/components/portal/guards";

const TABS: AdminSettingsTab[] = ["permissions", "levels", "points", "templates", "data", "audit"];

export const Route = createFileRoute("/portal/admin/settings")({
  head: () => ({ meta: [{ title: "إعدادات النظام | لوحة التحكم — قامات" }] }),
  validateSearch: (s: Record<string, unknown>): { tab?: AdminSettingsTab | undefined } => ({
    tab: TABS.includes(s["tab"] as AdminSettingsTab) ? (s["tab"] as AdminSettingsTab) : undefined,
  }),
  component: SettingsRoute,
});

function SettingsRoute() {
  const { tab } = Route.useSearch();
  return (
    <RequirePermission section="settings">
      <AdminSettingsPage tab={tab} />
    </RequirePermission>
  );
}
