import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/portal/auth/AuthPages";

export const Route = createFileRoute("/portal/reset-password")({
  head: () => ({ meta: [{ title: "تعيين كلمة مرور جديدة | بوابة أعضاء قامات" }] }),
  validateSearch: (s: Record<string, unknown>): { token?: string | undefined } => ({
    token: typeof s["token"] === "string" ? s["token"] : undefined,
  }),
  component: Reset,
});

function Reset() {
  const { token } = Route.useSearch();
  return <ResetPasswordPage token={token} />;
}
