import path from "node:path";
import { defineConfig } from "vitest/config";

// اختبارات منطق البوابة (القواعد، الصلاحيات، الخدمات التجريبية) — بيئة Node بلا متصفح.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
