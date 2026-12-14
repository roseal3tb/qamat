import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/components/portal/dashboard/DashboardPage";

export const Route = createFileRoute("/portal/")({
  head: () => ({ meta: [{ title: "الرئيسية | بوابة أعضاء قامات" }] }),
  validateSearch: (s: Record<string, unknown>): { announcement?: string | undefined } => ({
    announcement: typeof s["announcement"] === "string" ? s["announcement"] : undefined,
  }),
  component: Dashboard,
});

function Dashboard() {
  const { announcement } = Route.useSearch();
  return <DashboardPage announcementId={announcement} />;
}
