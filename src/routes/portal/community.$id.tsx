import { createFileRoute } from "@tanstack/react-router";
import { MemberProfilePage } from "@/components/portal/community/MemberProfilePage";

export const Route = createFileRoute("/portal/community/$id")({
  head: () => ({ meta: [{ title: "ملف العضو | بوابة أعضاء قامات" }] }),
  component: MemberProfile,
});

function MemberProfile() {
  const { id } = Route.useParams();
  return <MemberProfilePage id={id} />;
}
