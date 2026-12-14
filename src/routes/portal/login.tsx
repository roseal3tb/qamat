import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/portal/auth/AuthPages";

export const Route = createFileRoute("/portal/login")({
  head: () => ({ meta: [{ title: "تسجيل الدخول | بوابة أعضاء قامات" }] }),
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => ({
    redirect: typeof s["redirect"] === "string" ? s["redirect"] : undefined,
  }),
  component: Login,
});

function Login() {
  const { redirect } = Route.useSearch();
  return <LoginPage redirect={redirect} />;
}
