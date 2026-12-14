import { createFileRoute } from "@tanstack/react-router";
import { LabsPage } from "@/components/portal/labs/LabsPage";

export const Route = createFileRoute("/portal/labs")({
  head: () => ({ meta: [{ title: "مختبرات قامات | بوابة أعضاء قامات" }] }),
  component: LabsPage,
});
