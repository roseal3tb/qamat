/* إدارة الإدارات واللجان — القيادة، الأعضاء، الأداء، الأرشفة */
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  Building2,
  ChartColumn,
  Crown,
  FolderPlus,
  Layers,
  PencilLine,
  Plus,
  UsersRound,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { canManageDepartment, hasPermission, scopeOf } from "@/lib/portal/permissions";
import { useAction, useDepartmentStats, useDirectory } from "@/lib/portal/queries";
import { services } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import type { Committee, Department, DepartmentIcon } from "@/lib/portal/types";
import { departmentSchema, type DepartmentInput } from "@/lib/portal/validators";
import { cn } from "@/lib/utils";
import { DEPT_ICON } from "../ui/icons";
import { ConfirmDialog, PortalDialog } from "../ui/dialog";
import { MemberPicker } from "../ui/forms";
import { Avatar, Chip, ErrorState, Field, Meter, PButton, Skeleton, fmt } from "../ui/kit";
import { AdminHeader } from "./shared";

const TINTS = ["#19474c", "#1b264a", "#a88d68", "#5e8c80", "#4a5f8c", "#8a7150"];

export function AdminDepartmentsPage() {
  const { me, rp } = usePerms();
  const orgAdmin = hasPermission(me, "departments.manage", rp);
  const { dir, isError, refetch } = useDirectory(true);
  const deptsAll = dir?.departments;
  const [edit, setEdit] = useState<Department | "new" | null>(null);
  const [lead, setLead] = useState<Department | null>(null);
  const [members, setMembers] = useState<Department | null>(null);
  const [committee, setCommittee] = useState<{
    dept: Department;
    committee: Committee | null;
  } | null>(null);
  const [archive, setArchive] = useState<Department | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const list = useMemo(
    () =>
      (deptsAll ?? []).filter(
        (d) =>
          (scopeOf(me.role) === "org" || d.id === me.departmentId) && (showArchived || !d.archived),
      ),
    [deptsAll, me, showArchived],
  );
  if (isError) return <ErrorState onRetry={refetch} />;
  return (
    <div>
      <AdminHeader
        title="الإدارات واللجان"
        subtitle="هيكل قامات كما في صفحة «قاماتنا»، مع أدوات الإدارة."
        actions={
          orgAdmin && (
            <>
              <PButton variant="ghost" onClick={() => setShowArchived((s) => !s)}>
                {showArchived ? "إخفاء المؤرشفة" : "عرض المؤرشفة"}
              </PButton>
              <PButton icon={Plus} onClick={() => setEdit("new")}>
                إدارة جديدة
              </PButton>
            </>
          )
        }
      />
      {!dir ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {list.map((d) => (
            <li key={d.id}>
              <DeptCard
                d={d}
                dir={dir}
                canManage={canManageDepartment(me, rp, d)}
                orgAdmin={orgAdmin}
                onEdit={() => setEdit(d)}
                onLead={() => setLead(d)}
                onMembers={() => setMembers(d)}
                onCommittee={(c) => setCommittee({ dept: d, committee: c })}
                onArchive={() => setArchive(d)}
              />
            </li>
          ))}
        </ul>
      )}
      <DepartmentFormDialog
        dept={edit === "new" ? null : edit}
        open={edit !== null}
        onOpenChange={(o) => !o && setEdit(null)}
        limited={!orgAdmin}
      />
      {lead && <LeadershipDialog dept={lead} onClose={() => setLead(null)} />}
      {members && <AssignMembersDialog dept={members} onClose={() => setMembers(null)} />}
      {committee && (
        <CommitteeDialog
          dept={committee.dept}
          committee={committee.committee}
          onClose={() => setCommittee(null)}
        />
      )}
      <ArchiveDept dept={archive} onClose={() => setArchive(null)} />
    </div>
  );
}

type Dir = NonNullable<ReturnType<typeof useDirectory>["dir"]>;

function DeptCard({
  d,
  dir,
  canManage,
  orgAdmin,
  onEdit,
  onLead,
  onMembers,
  onCommittee,
  onArchive,
}: {
  d: Department;
  dir: Dir;
  canManage: boolean;
  orgAdmin: boolean;
  onEdit: () => void;
  onLead: () => void;
  onMembers: () => void;
  onCommittee: (c: Committee | null) => void;
  onArchive: () => void;
}) {
  const stats = useDepartmentStats(d.id);
  const Icon = DEPT_ICON[d.icon];
  const committees = dir.committees.filter((c) => c.departmentId === d.id);
  const members = dir.members.filter((m) => m.departmentId === d.id && m.status !== "archived");
  return (
    <article className={cn("qp-card flex h-full flex-col gap-4 p-5", d.archived && "opacity-70")}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="grid size-12 place-items-center rounded-2xl"
            style={{ color: d.tint, background: `color-mix(in srgb, ${d.tint} 10%, white)` }}
          >
            <Icon className="size-6" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold">{d.name}</h2>
            <p className="text-xs text-muted-foreground">
              {fmt(members.length)} عضو · {fmt(committees.length)} لجان {d.archived && "· مؤرشفة"}
            </p>
          </div>
        </div>
        {canManage && (
          <div className="flex gap-1">
            <PButton variant="ghost" size="icon-sm" aria-label={`تعديل ${d.name}`} onClick={onEdit}>
              <PencilLine className="size-4" />
            </PButton>
            {orgAdmin && (
              <PButton
                variant="ghost"
                size="icon-sm"
                aria-label={d.archived ? `استعادة ${d.name}` : `أرشفة ${d.name}`}
                onClick={onArchive}
              >
                {d.archived ? (
                  <ArchiveRestore className="size-4" />
                ) : (
                  <Archive className="size-4" />
                )}
              </PButton>
            )}
          </div>
        )}
      </header>
      {stats.data ? (
        <div className="grid grid-cols-4 gap-2 text-center">
          {(
            [
              ["نشطة", stats.data.activeTasks],
              ["مكتملة", stats.data.completedTasks],
              ["متأخرة", stats.data.overdueTasks],
              ["ساعات", stats.data.hours],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="qp-well py-2">
              <b className="block tabular-nums">{fmt(v)}</b>
              <span className="text-[11px] text-muted-foreground">{k}</span>
            </div>
          ))}
          <div className="col-span-4 flex items-center gap-2.5">
            <Meter value={stats.data.completionRate} className="flex-1" label="نسبة الإنجاز" />
            <span className="text-xs tabular-nums text-muted-foreground">
              إنجاز {stats.data.completionRate}%
            </span>
          </div>
        </div>
      ) : (
        <Skeleton className="h-24" />
      )}
      <div className="grid grid-cols-2 gap-2">
        {[
          ["القائد", dir.member(d.leaderId)],
          ["النائب", dir.member(d.deputyId)],
        ].map(([label, m]) => (
          <div key={label as string} className="qp-well flex items-center gap-2 p-2.5">
            <Avatar name={(m as { fullName: string } | undefined)?.fullName ?? "—"} size={30} />
            <span className="min-w-0">
              <span className="block text-[10.5px] text-muted-foreground">{label as string}</span>
              <b className="block truncate text-xs">
                {(m as { fullName: string } | undefined)?.fullName ?? "غير محدد"}
              </b>
            </span>
          </div>
        ))}
      </div>
      <div>
        <h3 className="mb-2 text-xs font-medium text-muted-foreground">اللجان</h3>
        <div className="flex flex-wrap gap-1.5">
          {committees.map((c) =>
            canManage ? (
              <button
                key={c.id}
                type="button"
                onClick={() => onCommittee(c)}
                className="rounded-full border border-[var(--qp-line)] bg-white/60 px-2.5 py-1 text-[11.5px] transition-colors hover:border-accent hover:bg-white"
              >
                {c.name} · {fmt(members.filter((m) => m.committeeId === c.id).length)}
              </button>
            ) : (
              <Chip key={c.id}>{c.name}</Chip>
            ),
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => onCommittee(null)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--qp-line-strong)] px-2.5 py-1 text-[11.5px] text-muted-foreground hover:text-primary"
            >
              <Plus className="size-3" /> لجنة
            </button>
          )}
        </div>
      </div>
      <footer className="mt-auto flex flex-wrap gap-2 border-t border-[var(--qp-line)] pt-4">
        {orgAdmin && (
          <PButton size="sm" variant="secondary" icon={Crown} onClick={onLead}>
            القيادة
          </PButton>
        )}
        {canManage && (
          <PButton size="sm" variant="secondary" icon={UsersRound} onClick={onMembers}>
            الأعضاء
          </PButton>
        )}
        <Link to="/portal/community/departments/$id" params={{ id: d.id }}>
          <PButton size="sm" variant="ghost" icon={ChartColumn}>
            الأداء والصفحة
          </PButton>
        </Link>
      </footer>
    </article>
  );
}

function DepartmentFormDialog({
  dept,
  open,
  onOpenChange,
  limited,
}: {
  dept: Department | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  limited: boolean;
}) {
  const ids = { n: useId(), d: useId() };
  const defaults = (): DepartmentInput => ({
    name: dept?.name ?? "",
    description: dept?.description ?? "",
    tint: dept?.tint ?? TINTS[0]!,
    icon: dept?.icon ?? "spark",
  });
  const form = useForm<DepartmentInput>({
    resolver: zodResolver(departmentSchema),
    defaultValues: defaults(),
  });
  useEffect(() => {
    if (open) form.reset(defaults());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dept?.id]);
  const save = useAction(
    (v: DepartmentInput) =>
      dept ? services.departments.update(dept.id, v) : services.departments.create(v),
    { success: dept ? "حُفظت الإدارة" : "أُنشئت الإدارة" },
  );
  const tint = form.watch("tint");
  const icon = form.watch("icon");
  const err = form.formState.errors;
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      dirty={form.formState.isDirty && !save.isPending}
      title={dept ? `تعديل ${dept.name}` : "إدارة جديدة"}
      description={
        limited
          ? "قادة الإدارات يحدّثون وصف إدارتهم؛ الاسم والهوية من صلاحية قيادة المبادرة."
          : undefined
      }
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            icon={FolderPlus}
            loading={save.isPending}
            onClick={() =>
              void form.handleSubmit((v) =>
                save.mutate(v, { onSuccess: () => onOpenChange(false) }),
              )()
            }
          >
            حفظ
          </PButton>
        </>
      }
    >
      <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-4">
        <Field label="اسم الإدارة" required htmlFor={ids.n} error={err.name?.message}>
          <input id={ids.n} className="qp-input" disabled={limited} {...form.register("name")} />
        </Field>
        <Field label="الوصف" htmlFor={ids.d} error={err.description?.message}>
          <textarea id={ids.d} rows={3} className="qp-input" {...form.register("description")} />
        </Field>
        {!limited && (
          <>
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium">لون الإدارة (من هوية قامات)</legend>
              <div className="flex flex-wrap gap-2">
                {TINTS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-label={`اللون ${t}`}
                    aria-pressed={tint === t}
                    onClick={() => form.setValue("tint", t, { shouldDirty: true })}
                    className={cn(
                      "size-9 rounded-full border-2 transition-transform",
                      tint === t ? "scale-110 border-foreground" : "border-white",
                    )}
                    style={{ background: t }}
                  />
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium">الأيقونة</legend>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(DEPT_ICON) as DepartmentIcon[]).map((k) => {
                  const I = DEPT_ICON[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-label={k}
                      aria-pressed={icon === k}
                      onClick={() => form.setValue("icon", k, { shouldDirty: true })}
                      className={cn(
                        "grid size-11 place-items-center rounded-2xl border transition-colors",
                        icon === k
                          ? "border-primary bg-[var(--qp-teal-soft)] text-primary"
                          : "border-[var(--qp-line)] bg-white/60 text-muted-foreground",
                      )}
                    >
                      <I className="size-5" />
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </>
        )}
      </form>
    </PortalDialog>
  );
}

function LeadershipDialog({ dept, onClose }: { dept: Department; onClose: () => void }) {
  const { dir } = useDirectory();
  const [leader, setLeader] = useState<string[]>(dept.leaderId ? [dept.leaderId] : []);
  const [deputy, setDeputy] = useState<string[]>(dept.deputyId ? [dept.deputyId] : []);
  const save = useAction(
    () => services.departments.setLeadership(dept.id, leader[0] ?? null, deputy[0] ?? null),
    { success: "حُدّثت قيادة الإدارة وأدوار الأعضاء" },
  );
  const candidates = (dir?.members ?? []).filter(
    (m) => m.status === "active" && m.role !== "super_admin" && m.role !== "admin",
  );
  const inDept = [...candidates].sort(
    (a, b) => Number(b.departmentId === dept.id) - Number(a.departmentId === dept.id),
  );
  return (
    <PortalDialog
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={`قيادة ${dept.name}`}
      description="يتحول دور القائد والنائب الجديدين تلقائيًا، ويعود السابقان لدور «عضو»."
      footer={
        <>
          <PButton variant="secondary" onClick={onClose}>
            إلغاء
          </PButton>
          <PButton
            loading={save.isPending}
            onClick={() => save.mutate(undefined, { onSuccess: onClose })}
          >
            حفظ القيادة
          </PButton>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="قائد الإدارة">
          <MemberPicker
            label="اختيار القائد"
            members={inDept}
            value={leader}
            onChange={setLeader}
            multiple={false}
          />
        </Field>
        <Field label="نائب الإدارة">
          <MemberPicker
            label="اختيار النائب"
            members={inDept.filter((m) => m.id !== leader[0])}
            value={deputy}
            onChange={setDeputy}
            multiple={false}
          />
        </Field>
      </div>
    </PortalDialog>
  );
}

function AssignMembersDialog({ dept, onClose }: { dept: Department; onClose: () => void }) {
  const { me, rp } = usePerms();
  const { dir } = useDirectory();
  const org = hasPermission(me, "departments.manage", rp);
  const [picked, setPicked] = useState<string[]>([]);
  const [committee, setCommittee] = useState("");
  const committees = (dir?.committees ?? []).filter((c) => c.departmentId === dept.id);
  const pool = (dir?.members ?? []).filter(
    (m) =>
      m.status !== "archived" &&
      m.role !== "super_admin" &&
      m.role !== "admin" &&
      (org || m.departmentId === dept.id),
  );
  const save = useAction(
    () => services.departments.assignMembers(dept.id, picked, committee || null),
    { success: `نُقل الأعضاء المختارون إلى ${dept.name}` },
  );
  return (
    <PortalDialog
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      dirty={picked.length > 0 && !save.isPending}
      title={`أعضاء ${dept.name}`}
      description={
        org ? "اختر أعضاء من أي إدارة لنقلهم، وحدد لجنتهم." : "يمكنك توزيع أعضاء إدارتك على لجانها."
      }
      footer={
        <>
          <PButton variant="secondary" onClick={onClose}>
            إلغاء
          </PButton>
          <PButton
            icon={Layers}
            disabled={!picked.length}
            loading={save.isPending}
            onClick={() => save.mutate(undefined, { onSuccess: onClose })}
          >
            تطبيق على {fmt(picked.length)}
          </PButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="اللجنة">
          <select
            className="qp-input"
            value={committee}
            onChange={(e) => setCommittee(e.target.value)}
          >
            <option value="">بدون لجنة</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="الأعضاء">
          <MemberPicker label="اختيار الأعضاء" members={pool} value={picked} onChange={setPicked} />
        </Field>
      </div>
    </PortalDialog>
  );
}

function CommitteeDialog({
  dept,
  committee,
  onClose,
}: {
  dept: Department;
  committee: Committee | null;
  onClose: () => void;
}) {
  const { dir } = useDirectory();
  const [name, setName] = useState(committee?.name ?? "");
  const [description, setDescription] = useState(committee?.description ?? "");
  const [leader, setLeader] = useState<string[]>(committee?.leaderId ? [committee.leaderId] : []);
  const save = useAction(
    () =>
      services.departments.saveCommittee({
        id: committee?.id,
        departmentId: dept.id,
        name,
        description,
        leaderId: leader[0] ?? null,
      }),
    { success: "حُفظت اللجنة" },
  );
  const candidates = (dir?.members ?? []).filter(
    (m) =>
      m.departmentId === dept.id &&
      m.status === "active" &&
      (m.role === "member" || m.role === "committee_leader"),
  );
  return (
    <PortalDialog
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      dirty={name !== (committee?.name ?? "") || description !== (committee?.description ?? "")}
      title={committee ? `تعديل ${committee.name}` : `لجنة جديدة في ${dept.name}`}
      footer={
        <>
          <PButton variant="secondary" onClick={onClose}>
            إلغاء
          </PButton>
          <PButton
            disabled={name.trim().length < 3}
            loading={save.isPending}
            onClick={() => save.mutate(undefined, { onSuccess: onClose })}
          >
            حفظ
          </PButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="اسم اللجنة" required>
          <input
            className="qp-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
          />
        </Field>
        <Field label="المهام والوصف">
          <textarea
            className="qp-input"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1200}
          />
        </Field>
        <Field label="قائد اللجنة" hint="يتحول دوره إلى «قائد لجنة» تلقائيًا">
          <MemberPicker
            label="اختيار قائد اللجنة"
            members={candidates}
            value={leader}
            onChange={setLeader}
            multiple={false}
          />
        </Field>
      </div>
    </PortalDialog>
  );
}

function ArchiveDept({ dept, onClose }: { dept: Department | null; onClose: () => void }) {
  const restore = !!dept?.archived;
  const act = useAction((d: Department) => services.departments.setArchived(d.id, !restore), {
    success: restore ? "استُعيدت الإدارة" : "أُرشفت الإدارة",
  });
  return (
    <ConfirmDialog
      open={!!dept}
      onOpenChange={(o) => !o && onClose()}
      title={restore ? `استعادة ${dept?.name ?? ""}؟` : `أرشفة ${dept?.name ?? ""}؟`}
      description={
        restore
          ? "تعود الإدارة للظهور في الدليل."
          : "يجب نقل أعضاء الإدارة أولًا. تبقى سجلاتها ومهامها محفوظة."
      }
      tone={restore ? "primary" : "danger"}
      confirmLabel={restore ? "استعادة" : "أرشفة"}
      loading={act.isPending}
      onConfirm={() => dept && act.mutate(dept, { onSuccess: onClose })}
    >
      <Building2 className="sr-only" />
    </ConfirmDialog>
  );
}
