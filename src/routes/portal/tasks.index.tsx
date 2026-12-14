import { createFileRoute } from "@tanstack/react-router";
import { TasksPage, type TasksTab } from "@/components/portal/tasks/TasksPage";

const TABS: TasksTab[] = ["mine", "open", "review", "managed"];

export const Route = createFileRoute("/portal/tasks/")({
  head: () => ({ meta: [{ title: "المهام | بوابة أعضاء قامات" }] }),
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: TasksTab | undefined; view?: "list" | "board" | undefined } => ({
    tab: TABS.includes(s["tab"] as TasksTab) ? (s["tab"] as TasksTab) : undefined,
    view: s["view"] === "board" || s["view"] === "list" ? s["view"] : undefined,
  }),
  component: Tasks,
});

function Tasks() {
  const { tab, view } = Route.useSearch();
  return <TasksPage tab={tab ?? "mine"} view={view ?? "list"} />;
}
