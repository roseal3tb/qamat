import { Cpu, Megaphone, Settings2, Share2, Sparkles, Users } from "lucide-react";
import type { DepartmentIcon } from "@/lib/portal/types";

/** أيقونات الإدارات (نفس أيقونات صفحة «قاماتنا») */
export const DEPT_ICON: Record<DepartmentIcon, typeof Users> = {
  cpu: Cpu,
  users: Users,
  megaphone: Megaphone,
  share: Share2,
  settings: Settings2,
  spark: Sparkles,
};
