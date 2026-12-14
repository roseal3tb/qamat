import { createFileRoute } from "@tanstack/react-router";
import { LeaderboardPage } from "@/components/portal/leaderboard/LeaderboardPage";

export const Route = createFileRoute("/portal/leaderboard")({
  head: () => ({ meta: [{ title: "لوحة الصدارة | بوابة أعضاء قامات" }] }),
  validateSearch: (
    s: Record<string, unknown>,
  ): { month?: string | undefined; board?: "members" | "leaders" | "departments" | undefined } => ({
    month:
      typeof s["month"] === "string" && /^\d{4}-\d{2}$/.test(s["month"]) ? s["month"] : undefined,
    board:
      s["board"] === "leaders" || s["board"] === "departments" || s["board"] === "members"
        ? s["board"]
        : undefined,
  }),
  component: Leaderboard,
});

function Leaderboard() {
  const { month, board } = Route.useSearch();
  return <LeaderboardPage month={month} board={board} />;
}
