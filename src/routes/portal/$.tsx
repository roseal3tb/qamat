import { createFileRoute } from "@tanstack/react-router";
import { PortalNotFound } from "@/components/portal/guards";

export const Route = createFileRoute("/portal/$")({
  head: () => ({ meta: [{ title: "صفحة غير موجودة | بوابة أعضاء قامات" }] }),
  component: () => <PortalNotFound />,
});
