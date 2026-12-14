import { createFileRoute } from "@tanstack/react-router";
import { DepartmentPage } from "@/components/portal/community/DepartmentPage";

export const Route = createFileRoute("/portal/community/departments/$id")({
  head: () => ({ meta: [{ title: "الإدارة | بوابة أعضاء قامات" }] }),
  component: Department,
});

function Department() {
  const { id } = Route.useParams();
  return <DepartmentPage id={id} />;
}
