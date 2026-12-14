import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/portal/profile/ProfilePage";

export const Route = createFileRoute("/portal/profile")({
  head: () => ({ meta: [{ title: "حسابي | بوابة أعضاء قامات" }] }),
  component: ProfilePage,
});
