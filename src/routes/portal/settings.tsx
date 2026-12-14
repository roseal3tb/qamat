import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage, type SettingsTab } from "@/components/portal/settings/SettingsPage";

const TABS: SettingsTab[] = [
  "account",
  "security",
  "notifications",
  "privacy",
  "appearance",
  "session",
];

export const Route = createFileRoute("/portal/settings")({
  head: () => ({ meta: [{ title: "الإعدادات | بوابة أعضاء قامات" }] }),
  validateSearch: (s: Record<string, unknown>): { tab?: SettingsTab | undefined } => ({
    tab: TABS.includes(s["tab"] as SettingsTab) ? (s["tab"] as SettingsTab) : undefined,
  }),
  component: Settings,
});

function Settings() {
  const { tab } = Route.useSearch();
  return <SettingsPage tab={tab ?? "account"} />;
}
