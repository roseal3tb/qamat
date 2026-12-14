import { createFileRoute } from "@tanstack/react-router";
import { TaskDetailPage } from "@/components/portal/tasks/TaskDetailPage";

export const Route = createFileRoute("/portal/tasks/$id")({
  head: () => ({ meta: [{ title: "تفاصيل المهمة | بوابة أعضاء قامات" }] }),
  component: TaskDetail,
});

function TaskDetail() {
  const { id } = Route.useParams();
  return <TaskDetailPage id={id} />;
}
