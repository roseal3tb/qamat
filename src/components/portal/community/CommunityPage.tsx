/* المجتمع — دليل الأعضاء والإدارات (من هيكل قامات المنشور) */
import { Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Building2, LayoutGrid, List, UserSearch, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { MEMBERSHIP_LABEL, ROLE_LABEL, ROLES } from "@/lib/portal/constants";
import { useDirectory } from "@/lib/portal/queries";
import { usePerms } from "@/lib/portal/session";
import type { Department, Member, MembershipStatus, Role } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { DEPT_ICON } from "../ui/icons";
import {
  Avatar,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  MembershipBadge,
  PageHeader,
  Pagination,
  SearchField,
  Segmented,
  Select,
  Skeleton,
  fmt,
  itemVariants,
  listVariants,
  usePaged,
} from "../ui/kit";

export function CommunityPage({
  tab,
  dept,
}: {
  tab: "members" | "departments";
  dept?: string | undefined;
}) {
  const navigate = useNavigate();
  const { dir, isError, refetch } = useDirectory();
  return (
    <div>
      <PageHeader
        title="مجتمع قامات"
        subtitle="الأعضاء والإدارات واللجان كما في هيكل قامات المنشور. يحترم الدليل إعدادات خصوصية كل عضو."
        actions={
          <Segmented
            id="community-tab"
            label="القسم"
            value={tab}
            onChange={(t) =>
              void navigate({ to: "/portal/community", search: { tab: t }, replace: true })
            }
            options={[
              { value: "members", label: "الأعضاء", icon: Users, count: dir?.members.length },
              {
                value: "departments",
                label: "الإدارات",
                icon: Building2,
                count: dir?.departments.length,
              },
            ]}
          />
        }
      />
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : !dir ? (
        <GridSkeleton />
      ) : tab === "departments" ? (
        <Departments dir={dir} />
      ) : (
        <Members dir={dir} initialDept={dept} />
      )}
    </div>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-44" />
      ))}
    </div>
  );
}

type Dir = NonNullable<ReturnType<typeof useDirectory>["dir"]>;

function Members({ dir, initialDept }: { dir: Dir; initialDept?: string | undefined }) {
  const { me } = usePerms();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState(initialDept ?? "all");
  const [role, setRole] = useState<Role | "all">("all");
  const [status, setStatus] = useState<MembershipStatus | "all">("all");
  const [view, setView] = useState<"grid" | "list">("grid");

  const list = useMemo(() => {
    const rank: Record<Role, number> = {
      super_admin: 0,
      admin: 1,
      dept_leader: 2,
      dept_deputy: 3,
      committee_leader: 4,
      member: 5,
    };
    return dir.members
      .filter((m) => !q.trim() || m.fullName.includes(q.trim()) || m.position.includes(q.trim()))
      .filter(
        (m) =>
          dept === "all" || (dept === "leadership" ? !m.departmentId : m.departmentId === dept),
      )
      .filter((m) => role === "all" || m.role === role)
      .filter((m) => status === "all" || m.status === status)
      .sort((a, b) => rank[a.role] - rank[b.role] || a.fullName.localeCompare(b.fullName, "ar"));
  }, [dir.members, q, dept, role, status]);
  const paged = usePaged(list, view === "grid" ? 16 : 20, `${q}|${dept}|${role}|${status}|${view}`);

  return (
    <>
      <Card className="mb-5 grid grid-cols-2 gap-2.5 p-3 sm:p-3.5 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="ابحث بالاسم أو المنصب"
          className="col-span-2 lg:col-span-1"
        />
        <Select
          label="الإدارة"
          value={dept}
          onChange={setDept}
          options={[
            { value: "all", label: "كل الإدارات" },
            { value: "leadership", label: "قيادة المبادرة" },
            ...dir.departments.map((d) => ({ value: d.id, label: d.name })),
          ]}
        />
        <Select
          label="المنصب"
          value={role}
          onChange={(v) => setRole(v as Role | "all")}
          options={[
            { value: "all", label: "كل المناصب" },
            ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] })),
          ]}
        />
        <Select
          label="حالة العضوية"
          value={status}
          onChange={(v) => setStatus(v as MembershipStatus | "all")}
          options={[
            { value: "all", label: "كل الحالات" },
            ...(["active", "on_leave", "inactive"] as const).map((s) => ({
              value: s,
              label: MEMBERSHIP_LABEL[s],
            })),
          ]}
        />
        <div className="col-span-2 flex justify-end lg:col-span-1">
          <Segmented
            id="community-view"
            label="طريقة العرض"
            value={view}
            onChange={setView}
            options={[
              { value: "grid", label: "شبكة", icon: LayoutGrid },
              { value: "list", label: "قائمة", icon: List },
            ]}
          />
        </div>
      </Card>

      {list.length === 0 ? (
        <Card className="p-2">
          <EmptyState
            icon={UserSearch}
            title="لا أعضاء مطابقون"
            description="جرّب تغيير البحث أو المرشحات."
          />
        </Card>
      ) : view === "grid" ? (
        <motion.ul
          variants={listVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4"
        >
          {paged.slice.map((m) => (
            <motion.li key={m.id} variants={itemVariants}>
              <MemberCard
                m={m}
                dept={dir.department(m.departmentId)}
                committee={dir.committee(m.committeeId)?.name}
                isMe={m.id === me.id}
              />
            </motion.li>
          ))}
        </motion.ul>
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-[var(--qp-line)]">
            {paged.slice.map((m) => (
              <li key={m.id}>
                <Link
                  to="/portal/community/$id"
                  params={{ id: m.id }}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/60"
                >
                  <Avatar name={m.fullName} src={m.avatar} size={40} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[13.5px]">
                      {m.fullName}
                      {m.id === me.id && (
                        <span className="ms-1.5 text-[11px] font-normal text-accent-strong">
                          (أنت)
                        </span>
                      )}
                    </b>
                    <span className="block truncate text-xs text-muted-foreground">
                      {m.position}
                    </span>
                  </span>
                  <span className="hidden text-xs text-muted-foreground md:block">
                    {dir.committee(m.committeeId)?.name ??
                      dir.department(m.departmentId)?.name ??
                      "قيادة المبادرة"}
                  </span>
                  <MembershipBadge status={m.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Pagination
        page={paged.page}
        pages={paged.pages}
        onChange={paged.setPage}
        total={list.length}
      />
    </>
  );
}

function MemberCard({
  m,
  dept,
  committee,
  isMe,
}: {
  m: Member;
  dept: Department | undefined;
  committee: string | undefined;
  isMe: boolean;
}) {
  const tint = dept?.tint ?? "#1b264a";
  return (
    <Link
      to="/portal/community/$id"
      params={{ id: m.id }}
      className="qp-card qp-card-hover group relative flex h-full flex-col items-center gap-2.5 overflow-hidden px-3 pb-4 pt-5 text-center"
      style={{ "--tint": tint } as React.CSSProperties}
    >
      <span
        className="absolute inset-x-0 top-0 h-[3px] origin-center scale-x-0 bg-[var(--tint)] transition-transform duration-500 group-hover:scale-x-100"
        aria-hidden
      />
      <Avatar
        name={m.fullName}
        src={m.avatar}
        size={60}
        ring={m.role !== "member" ? "#a88d68" : undefined}
      />
      <div className="min-w-0">
        <b className="block truncate text-[13.5px]">{m.fullName}</b>
        <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-5 text-muted-foreground">
          {m.position}
        </span>
      </div>
      <span className="mt-auto truncate text-[11px] text-muted-foreground">
        {committee ?? dept?.name ?? "قيادة المبادرة"}
      </span>
      <div className="flex flex-wrap justify-center gap-1">
        {m.status !== "active" && <MembershipBadge status={m.status} />}
        {isMe && <Chip tone="gold">أنت</Chip>}
      </div>
    </Link>
  );
}

function Departments({ dir }: { dir: Dir }) {
  return (
    <motion.ul
      variants={listVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      {dir.departments.map((d) => {
        const Icon = DEPT_ICON[d.icon];
        const members = dir.members.filter((m) => m.departmentId === d.id);
        const committees = dir.committees.filter((c) => c.departmentId === d.id);
        const leader = dir.member(d.leaderId);
        const deputy = dir.member(d.deputyId);
        return (
          <motion.li key={d.id} variants={itemVariants}>
            <Link
              to="/portal/community/departments/$id"
              params={{ id: d.id }}
              className="qp-card qp-card-hover flex h-full flex-col gap-4 p-5"
            >
              <div className="flex items-center gap-3">
                <span
                  className="grid size-12 place-items-center rounded-2xl"
                  style={{
                    color: d.tint,
                    background: `color-mix(in srgb, ${d.tint} 10%, white)`,
                    border: `1px solid color-mix(in srgb, ${d.tint} 22%, transparent)`,
                  }}
                >
                  <Icon className="size-6" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[15.5px] font-semibold">{d.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {fmt(members.length)} عضو · {fmt(committees.length)}{" "}
                    {committees.length === 1 ? "لجنة" : "لجان"}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {committees.map((c) => (
                  <Chip key={c.id} tone="muted">
                    {c.name}
                  </Chip>
                ))}
              </div>
              <div className="mt-auto grid grid-cols-2 gap-2 border-t border-[var(--qp-line)] pt-4">
                {[
                  ["القائد", leader],
                  ["النائب", deputy],
                ].map(([label, m]) => (
                  <div key={label as string} className={cn("flex items-center gap-2")}>
                    <Avatar
                      name={(m as Member | undefined)?.fullName ?? "—"}
                      src={(m as Member | undefined)?.avatar}
                      size={30}
                    />
                    <span className="min-w-0">
                      <span className="block text-[10.5px] text-muted-foreground">
                        {label as string}
                      </span>
                      <b className="block truncate text-xs">
                        {(m as Member | undefined)?.fullName ?? "—"}
                      </b>
                    </span>
                  </div>
                ))}
              </div>
            </Link>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}
