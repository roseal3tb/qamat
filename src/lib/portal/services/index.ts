/* =========================================================================
   نقطة الدخول الوحيدة للخدمات — الواجهة تستورد `services` من هنا فقط.
   عند ربط الخادم: أضف تنفيذ HTTP يطابق PortalServices، واختره حسب apiConfig.mode.
   ========================================================================= */
import { subscribe } from "../mock/db";
import type { PortalServices } from "./contracts";
import { mockAuth } from "./mock/auth";
import { mockLabs, mockReports, mockSettings } from "./mock/admin";
import { mockAnnouncements, mockNotifications } from "./mock/comms";
import { mockDepartments } from "./mock/departments";
import { mockMembers } from "./mock/members";
import { mockLeaderboard, mockRecognition } from "./mock/recognition";
import { mockTasks } from "./mock/tasks";

export const mockServices: PortalServices = {
  auth: mockAuth,
  members: mockMembers,
  departments: mockDepartments,
  tasks: mockTasks,
  notifications: mockNotifications,
  leaderboard: mockLeaderboard,
  recognition: mockRecognition,
  announcements: mockAnnouncements,
  settings: mockSettings,
  reports: mockReports,
  labs: mockLabs,
  subscribe,
};

/** الوضع الحالي تجريبي فقط. انظر BACKEND_INTEGRATION.md لإضافة تنفيذ الخادم. */
export const services: PortalServices = mockServices;

/**
 * هل البيانات المعروضة تجريبية؟ تُظهر الواجهة شارة «نسخة تجريبية» ما دامت true.
 * عند إضافة httpServices: اجعلها `services === mockServices`.
 */
export const isDemoData = true;

export type * from "./contracts";
