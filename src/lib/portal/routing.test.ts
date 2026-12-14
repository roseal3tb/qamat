import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";

// مطابقة المسارات دون تشغيلها: كل صفحة في البوابة (والموقع) لها مسار فعلي.
const router = () => createRouter({ routeTree, context: { queryClient: new QueryClient() } });

describe("مسارات البوابة", () => {
  it.each([
    ["/portal/login", "/portal/login"],
    ["/portal/forgot-password", "/portal/forgot-password"],
    ["/portal/reset-password", "/portal/reset-password"],
    ["/portal", "/portal/"],
    ["/portal/profile", "/portal/profile"],
    ["/portal/tasks", "/portal/tasks/"],
    ["/portal/tasks/abc", "/portal/tasks/$id"],
    ["/portal/community", "/portal/community/"],
    ["/portal/community/m001", "/portal/community/$id"],
    ["/portal/community/departments/ops", "/portal/community/departments/$id"],
    ["/portal/leaderboard", "/portal/leaderboard"],
    ["/portal/recognition", "/portal/recognition/"],
    ["/portal/recognition/x", "/portal/recognition/$id"],
    ["/portal/notifications", "/portal/notifications"],
    ["/portal/labs", "/portal/labs"],
    ["/portal/settings", "/portal/settings"],
    ["/portal/admin", "/portal/admin/"],
    ["/portal/admin/members", "/portal/admin/members"],
    ["/portal/admin/departments", "/portal/admin/departments"],
    ["/portal/admin/tasks", "/portal/admin/tasks"],
    ["/portal/admin/announcements", "/portal/admin/announcements"],
    ["/portal/admin/recognition", "/portal/admin/recognition"],
    ["/portal/admin/reports", "/portal/admin/reports"],
    ["/portal/admin/settings", "/portal/admin/settings"],
    ["/portal/does-not-exist", "/portal/$"],
  ])("%s", (path, routeId) => {
    const matches = router().matchRoutes(path);
    expect(matches.at(-1)?.routeId).toBe(routeId);
  });

  it("صفحات الموقع العامة ما زالت تعمل", () => {
    for (const path of ["/", "/programs", "/impact", "/featured", "/team", "/join", "/contact"]) {
      const last = router().matchRoutes(path).at(-1)?.routeId;
      expect(last).not.toBe(rootRouteId);
    }
  });
});
