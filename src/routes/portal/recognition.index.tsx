import { createFileRoute } from "@tanstack/react-router";
import { RecognitionPage } from "@/components/portal/recognition/RecognitionPage";

export const Route = createFileRoute("/portal/recognition/")({
  head: () => ({ meta: [{ title: "التميز والتكريم | بوابة أعضاء قامات" }] }),
  validateSearch: (s: Record<string, unknown>): { period?: string | undefined } => ({
    period: typeof s["period"] === "string" ? s["period"] : undefined,
  }),
  component: Recognition,
});

function Recognition() {
  const { period } = Route.useSearch();
  return <RecognitionPage periodId={period} />;
}
