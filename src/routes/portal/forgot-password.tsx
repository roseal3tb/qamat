import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "@/components/portal/auth/AuthPages";

export const Route = createFileRoute("/portal/forgot-password")({
  head: () => ({ meta: [{ title: "استعادة كلمة المرور | بوابة أعضاء قامات" }] }),
  component: ForgotPasswordPage,
});
