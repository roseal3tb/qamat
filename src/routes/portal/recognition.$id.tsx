import { createFileRoute } from "@tanstack/react-router";
import { RecognitionEntryPage } from "@/components/portal/recognition/RecognitionEntryPage";

export const Route = createFileRoute("/portal/recognition/$id")({
  head: () => ({ meta: [{ title: "شهادة تميز | بوابة أعضاء قامات" }] }),
  component: Entry,
});

function Entry() {
  const { id } = Route.useParams();
  return <RecognitionEntryPage id={id} />;
}
