import { Link } from "@tanstack/react-router";
import { ChevronRight, ClipboardPlus } from "lucide-react";
import { useState } from "react";
import { canCreateTaskIn } from "@/lib/portal/permissions";
import { useMember } from "@/lib/portal/queries";
import { usePerms } from "@/lib/portal/session";
import { PortalNotFound } from "../guards";
import { ProfileView } from "../profile/ProfileView";
import { TaskFormDialog } from "../tasks/TaskFormDialog";
import { ErrorState, PButton, PageSkeleton } from "../ui/kit";

export function MemberProfilePage({ id }: { id: string }) {
  const { me, rp } = usePerms();
  const q = useMember(id);
  const [assign, setAssign] = useState(false);
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (q.isPending) return <PageSkeleton rows={2} />;
  const m = q.data;
  if (!m) return <PortalNotFound title="العضو غير موجود" />;
  const canAssign =
    m.id !== me.id &&
    !!m.departmentId &&
    m.status === "active" &&
    canCreateTaskIn(me, rp, m.departmentId, me.role === "committee_leader" ? m.committeeId : null);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/portal/community"
          className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-primary"
        >
          <ChevronRight className="size-4" /> المجتمع
        </Link>
        {canAssign && (
          <PButton icon={ClipboardPlus} size="sm" onClick={() => setAssign(true)}>
            إسناد مهمة
          </PButton>
        )}
      </div>
      <ProfileView member={m} />
      {canAssign && (
        <TaskFormDialog
          open={assign}
          onOpenChange={setAssign}
          defaults={{
            departmentId: m.departmentId ?? undefined,
            committeeId: m.committeeId,
            assigneeId: m.id,
          }}
        />
      )}
    </div>
  );
}
