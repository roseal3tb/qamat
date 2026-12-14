/* حراسة المسارات: صفحة «غير مصرح» و«غير موجود» داخل البوابة */
import { Link } from "@tanstack/react-router";
import { Compass, ShieldOff } from "lucide-react";
import type { ReactNode } from "react";
import type { AdminSection } from "@/lib/portal/permissions";
import { canOpenAdminSection } from "@/lib/portal/permissions";
import { usePerms } from "@/lib/portal/session";
import type { Permission } from "@/lib/portal/types";
import { Card, EmptyState, PButton } from "./ui/kit";

export function Unauthorized({ message }: { message?: string | undefined }) {
  return (
    <Card className="mx-auto mt-6 max-w-xl p-2">
      <EmptyState
        icon={ShieldOff}
        title="هذه الصفحة خارج صلاحياتك"
        description={
          message ??
          "لا يملك دورك الحالي صلاحية الوصول إلى هذه الصفحة. إن كنت تحتاجها لعملك، تواصل مع قائد إدارتك أو قيادة المبادرة."
        }
        action={
          <Link to="/portal">
            <PButton variant="secondary" size="sm">
              العودة إلى الرئيسية
            </PButton>
          </Link>
        }
      />
    </Card>
  );
}

export function PortalNotFound({ title = "الصفحة غير موجودة" }: { title?: string | undefined }) {
  return (
    <Card className="mx-auto mt-6 max-w-xl p-2">
      <EmptyState
        icon={Compass}
        title={title}
        description="ربما تغيّر الرابط أو حُذف المحتوى. يمكنك العودة إلى الرئيسية والمتابعة من هناك."
        action={
          <Link to="/portal">
            <PButton variant="secondary" size="sm">
              العودة إلى الرئيسية
            </PButton>
          </Link>
        }
      />
    </Card>
  );
}

/** يعرض المحتوى إن كانت لدى المستخدم الصلاحية، وإلا صفحة «غير مصرح» */
export function RequirePermission({
  permission,
  section,
  children,
}: {
  permission?: Permission | undefined;
  section?: AdminSection | undefined;
  children: ReactNode;
}) {
  const { me, rp, can } = usePerms();
  const ok =
    (permission ? can(permission) : true) &&
    (section ? canOpenAdminSection(me, rp, section) : true);
  return ok ? <>{children}</> : <Unauthorized />;
}
