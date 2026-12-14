/* =========================================================================
   خطافات البيانات — React Query فوق عقود الخدمات
   كل المفاتيح تحت ["portal", …] وتُحدَّث تلقائيًا عند أي تغيير في البيانات.
   ========================================================================= */
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";
import { errorMessage } from "./errors";
import { services } from "./services";
import type { MemberFilter, TaskQuery } from "./services/contracts";
import type { Board, Committee, Department, Member } from "./types";

const k = (...parts: unknown[]) => ["portal", ...parts];

/* ----------------------------- الهيكل ----------------------------- */

export interface Directory {
  members: Member[];
  departments: Department[];
  committees: Committee[];
  member: (id: string | null | undefined) => Member | undefined;
  department: (id: string | null | undefined) => Department | undefined;
  committee: (id: string | null | undefined) => Committee | undefined;
}

export function useDirectory(includeArchived = false): {
  dir: Directory | null;
  isError: boolean;
  refetch: () => void;
} {
  const members = useQuery({
    queryKey: k("members", { includeArchived }),
    queryFn: () => services.members.list({ includeArchived }),
  });
  const departments = useQuery({
    queryKey: k("departments", includeArchived),
    queryFn: () => services.departments.list(includeArchived),
  });
  const committees = useQuery({
    queryKey: k("committees"),
    queryFn: () => services.departments.committees(),
  });
  const dir = useMemo<Directory | null>(() => {
    if (!members.data || !departments.data || !committees.data) return null;
    const mm = new Map(members.data.map((m) => [m.id, m]));
    const dd = new Map(departments.data.map((d) => [d.id, d]));
    const cc = new Map(committees.data.map((c) => [c.id, c]));
    return {
      members: members.data,
      departments: departments.data,
      committees: committees.data,
      member: (id) => (id ? mm.get(id) : undefined),
      department: (id) => (id ? dd.get(id) : undefined),
      committee: (id) => (id ? cc.get(id) : undefined),
    };
  }, [members.data, departments.data, committees.data]);
  return {
    dir,
    isError: members.isError || departments.isError || committees.isError,
    refetch: () => {
      void members.refetch();
      void departments.refetch();
      void committees.refetch();
    },
  };
}

export const useMembers = (filter: MemberFilter) =>
  useQuery({ queryKey: k("members", filter), queryFn: () => services.members.list(filter) });
export const useMember = (id: string) =>
  useQuery({ queryKey: k("member", id), queryFn: () => services.members.get(id) });
export const useMemberStats = (id: string, enabled = true) =>
  useQuery({
    queryKey: k("member-stats", id),
    queryFn: () => services.members.stats(id),
    enabled,
    retry: false,
  });
export const useMemberMonthly = (id: string, months = 6, enabled = true) =>
  useQuery({
    queryKey: k("member-monthly", id, months),
    queryFn: () => services.members.monthly(id, months),
    enabled,
    retry: false,
  });
export const useActivity = (id: string) =>
  useQuery({ queryKey: k("activity", id), queryFn: () => services.members.activity(id) });
export const useAchievements = (id: string) =>
  useQuery({ queryKey: k("achievements", id), queryFn: () => services.members.achievements(id) });
export const useContributions = (id: string, enabled = true) =>
  useQuery({
    queryKey: k("contributions", id),
    queryFn: () => services.members.contributions(id),
    enabled,
    retry: false,
  });

export const useDepartmentStats = (id: string, month?: string) =>
  useQuery({
    queryKey: k("dept-stats", id, month ?? null),
    queryFn: () => services.departments.stats(id, month),
  });
export const useDepartmentMonthly = (id: string, months = 6) =>
  useQuery({
    queryKey: k("dept-monthly", id, months),
    queryFn: () => services.departments.monthly(id, months),
  });

/* ----------------------------- المهام ----------------------------- */

export const useTasks = (query: TaskQuery, enabled = true) =>
  useQuery({ queryKey: k("tasks", query), queryFn: () => services.tasks.list(query), enabled });
export const useTask = (id: string) =>
  useQuery({ queryKey: k("task", id), queryFn: () => services.tasks.get(id), retry: false });
export const useTaskComments = (id: string, enabled = true) =>
  useQuery({ queryKey: k("comments", id), queryFn: () => services.tasks.comments(id), enabled });

/* ----------------------------- التواصل ----------------------------- */

export const useNotifications = () =>
  useQuery({ queryKey: k("notifications"), queryFn: () => services.notifications.list() });
export const useAnnouncementsFeed = () =>
  useQuery({ queryKey: k("announcements", "feed"), queryFn: () => services.announcements.feed() });
export const useAnnouncementsManage = () =>
  useQuery({
    queryKey: k("announcements", "manage"),
    queryFn: () => services.announcements.manage(),
  });

/* ----------------------------- الصدارة والتكريم ----------------------------- */

export const useLeaderboard = (month: string, board: Board) =>
  useQuery({
    queryKey: k("leaderboard", month, board),
    queryFn: () => services.leaderboard.members(month, board),
  });
export const useDepartmentBoard = (month: string) =>
  useQuery({
    queryKey: k("dept-board", month),
    queryFn: () => services.leaderboard.departments(month),
  });
export const useRankHistory = (months = 6) =>
  useQuery({
    queryKey: k("rank-history", months),
    queryFn: () => services.leaderboard.history(months),
  });
export const useBoardMonths = () =>
  useQuery({ queryKey: k("board-months"), queryFn: () => services.leaderboard.months() });

export const useRecognitionPeriods = () =>
  useQuery({
    queryKey: k("recognition", "periods"),
    queryFn: () => services.recognition.periods(),
  });
export const useRecognitionEntries = (periodId?: string) =>
  useQuery({
    queryKey: k("recognition", "entries", periodId ?? null),
    queryFn: () => services.recognition.entries(periodId),
  });
export const useRecognitionEntry = (id: string) =>
  useQuery({
    queryKey: k("recognition", "entry", id),
    queryFn: () => services.recognition.entry(id),
  });

/* ----------------------------- الإدارة ----------------------------- */

export const useLabs = () => useQuery({ queryKey: k("labs"), queryFn: () => services.labs.list() });
export const useOverview = (month?: string) =>
  useQuery({
    queryKey: k("overview", month ?? null),
    queryFn: () => services.reports.overview(month),
  });
export const useMemberReport = (month?: string, enabled = true) =>
  useQuery({
    queryKey: k("member-report", month ?? null),
    queryFn: () => services.reports.members(month),
    enabled,
  });
export const useAudit = (enabled = true) =>
  useQuery({ queryKey: k("audit"), queryFn: () => services.reports.audit(), enabled });

/* ----------------------------- الإجراءات ----------------------------- */

/**
 * يغلّف أي إجراء: حالة تحميل، ورسالة نجاح، ورسالة خطأ عربية.
 * البيانات تتحدث تلقائيًا بعد أي تعديل، فلا حاجة لإبطال المفاتيح يدويًا.
 */
export function useAction<TArgs, TResult>(
  fn: (args: TArgs) => Promise<TResult>,
  opts: {
    success?: string | ((r: TResult) => string) | undefined;
    silentError?: boolean | undefined;
  } = {},
) {
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      const msg = typeof opts.success === "function" ? opts.success(r) : opts.success;
      if (msg) toast.success(msg);
    },
    onError: (e) => {
      if (!opts.silentError) toast.error(errorMessage(e));
    },
  });
}
