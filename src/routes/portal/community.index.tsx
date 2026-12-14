import { createFileRoute } from "@tanstack/react-router";
import { CommunityPage } from "@/components/portal/community/CommunityPage";

export const Route = createFileRoute("/portal/community/")({
  head: () => ({ meta: [{ title: "المجتمع | بوابة أعضاء قامات" }] }),
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: "members" | "departments" | undefined; dept?: string | undefined } => ({
    tab:
      s["tab"] === "departments" ? "departments" : s["tab"] === "members" ? "members" : undefined,
    dept: typeof s["dept"] === "string" ? s["dept"] : undefined,
  }),
  component: Community,
});

function Community() {
  const { tab, dept } = Route.useSearch();
  return <CommunityPage tab={tab ?? "members"} dept={dept} />;
}
