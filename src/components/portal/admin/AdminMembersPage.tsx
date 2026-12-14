/* إدارة الأعضاء — إضافة، تعديل، أدوار، حالات، أرشفة، استيراد وتصدير */
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import {
  Archive,
  ArchiveRestore,
  Eye,
  FileUp,
  PencilLine,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { MEMBERSHIP_LABEL, ROLE_LABEL, ROLES } from "@/lib/portal/constants";
import { fullDate, todayISO } from "@/lib/portal/dates";
import { errorMessage } from "@/lib/portal/errors";
import { downloadCSV, parseCSV, readFileAsText, toCSV } from "@/lib/portal/files";
import { assignableRoles, canManageMember, scopeOf } from "@/lib/portal/permissions";
import { useAction, useDirectory, useMemberStats } from "@/lib/portal/queries";
import { services, type ImportResult, type MemberUpsert } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import type { Member, MembershipStatus, Role } from "@/lib/portal/types";
import { memberSchema, type MemberInput } from "@/lib/portal/validators";
import { ConfirmDialog, PortalDialog } from "../ui/dialog";
import {
  Avatar,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Field,
  LevelBadge,
  MembershipBadge,
  PButton,
  Pagination,
  SearchField,
  Select,
  Skeleton,
  fmt,
  usePaged,
} from "../ui/kit";
import { AdminHeader, ExportMenu, ResponsiveTable } from "./shared";

type Sort = "name" | "joined" | "role";

export function AdminMembersPage() {
  const { me, rp, can } = usePerms();
  const { dir, isError, refetch } = useDirectory(true);
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("all");
  const [role, setRole] = useState<Role | "all">("all");
  const [status, setStatus] = useState<MembershipStatus | "all">("all");
  const [sort, setSort] = useState<Sort>("role");
  const [edit, setEdit] = useState<Member | "new" | null>(null);
  const [view, setView] = useState<Member | null>(null);
  const [archive, setArchive] = useState<Member | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const org = scopeOf(me.role) === "org";
  const setStatusAction = useAction(
    (v: { id: string; status: MembershipStatus }) => services.members.setStatus(v.id, v.status),
    {
      success: (_r) => "حُدّثت الحالة",
    },
  );

  const rows = useMemo(() => {
    if (!dir) return [];
    const rank: Record<Role, number> = {
      super_admin: 0,
      admin: 1,
      dept_leader: 2,
      dept_deputy: 3,
      committee_leader: 4,
      member: 5,
    };
    return dir.members
      .filter((m) => org || m.departmentId === me.departmentId)
      .filter(
        (m) =>
          !q.trim() ||
          m.fullName.includes(q.trim()) ||
          m.email.includes(q.trim().toLowerCase()) ||
          m.position.includes(q.trim()),
      )
      .filter(
        (m) => dept === "all" || (dept === "none" ? !m.departmentId : m.departmentId === dept),
      )
      .filter((m) => role === "all" || m.role === role)
      .filter((m) => (status === "all" ? m.status !== "archived" : m.status === status))
      .sort((a, b) =>
        sort === "name"
          ? a.fullName.localeCompare(b.fullName, "ar")
          : sort === "joined"
            ? b.joinedAt.localeCompare(a.joinedAt)
            : rank[a.role] - rank[b.role] || a.fullName.localeCompare(b.fullName, "ar"),
      );
  }, [dir, org, me.departmentId, q, dept, role, status, sort]);
  const paged = usePaged(rows, 15, `${q}|${dept}|${role}|${status}|${sort}`);

  if (isError) return <ErrorState onRetry={refetch} />;
  return (
    <div>
      <AdminHeader
        title="الأعضاء"
        subtitle={dir ? `${fmt(rows.length)} عضو مطابق` : undefined}
        actions={
          <>
            <ExportMenu entity="members" />
            {can("members.manage") && (
              <>
                <PButton variant="secondary" icon={Upload} onClick={() => setImportOpen(true)}>
                  استيراد
                </PButton>
                <PButton icon={UserPlus} onClick={() => setEdit("new")}>
                  إضافة عضو
                </PButton>
              </>
            )}
          </>
        }
      />
      <Card className="mb-5 grid grid-cols-2 gap-2.5 p-3 sm:p-3.5 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
        <SearchField
          value={q}
          onChange={setQ}
          placeholder="الاسم، البريد، أو المنصب"
          className="col-span-2 lg:col-span-1"
        />
        {org && (
          <Select
            label="الإدارة"
            value={dept}
            onChange={setDept}
            options={[
              { value: "all", label: "كل الإدارات" },
              { value: "none", label: "قيادة المبادرة" },
              ...(dir?.departments ?? []).map((d) => ({ value: d.id, label: d.name })),
            ]}
          />
        )}
        <Select
          label="الدور"
          value={role}
          onChange={(v) => setRole(v as Role | "all")}
          options={[
            { value: "all", label: "كل الأدوار" },
            ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] })),
          ]}
        />
        <Select
          label="الحالة"
          value={status}
          onChange={(v) => setStatus(v as MembershipStatus | "all")}
          options={[
            { value: "all", label: "كل الحالات" },
            ...(["active", "on_leave", "inactive", "archived"] as const).map((s) => ({
              value: s,
              label: MEMBERSHIP_LABEL[s],
            })),
          ]}
        />
        <Select
          label="الترتيب"
          value={sort}
          onChange={(v) => setSort(v as Sort)}
          options={[
            { value: "role", label: "حسب الدور" },
            { value: "name", label: "حسب الاسم" },
            { value: "joined", label: "الأحدث انضمامًا" },
          ]}
        />
      </Card>

      {!dir ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <ResponsiveTable
            caption="قائمة الأعضاء"
            rows={paged.slice}
            rowKey={(m) => m.id}
            empty={
              <Card className="p-2">
                <EmptyState icon={Users} title="لا أعضاء مطابقون" />
              </Card>
            }
            mobileTitle={(m) => (
              <div className="flex items-center gap-3">
                <Avatar name={m.fullName} src={m.avatar} size={38} />
                <span className="min-w-0">
                  <b className="block truncate text-[14px]">{m.fullName}</b>
                  <span className="block truncate text-xs text-muted-foreground">{m.position}</span>
                </span>
              </div>
            )}
            cols={[
              {
                key: "name",
                label: "العضو",
                desktopOnly: true,
                render: (m) => (
                  <div className="flex items-center gap-3">
                    <Avatar name={m.fullName} src={m.avatar} size={34} />
                    <span className="min-w-0">
                      <b className="block max-w-[14rem] truncate font-medium">{m.fullName}</b>
                      <span
                        className="block max-w-[14rem] truncate text-[11.5px] text-muted-foreground"
                        dir="ltr"
                        style={{ textAlign: "right" }}
                      >
                        {m.email}
                      </span>
                    </span>
                  </div>
                ),
              },
              {
                key: "role",
                label: "الدور",
                render: (m) => (
                  <Chip tone={m.role === "member" ? "muted" : "teal"}>{ROLE_LABEL[m.role]}</Chip>
                ),
              },
              {
                key: "dept",
                label: "الإدارة / اللجنة",
                render: (m) => (
                  <span className="text-[12.5px]">
                    {dir.committee(m.committeeId)?.name ??
                      dir.department(m.departmentId)?.name ??
                      "قيادة المبادرة"}
                  </span>
                ),
              },
              {
                key: "status",
                label: "الحالة",
                render: (m) =>
                  canManageMember(me, rp, m) && m.status !== "archived" ? (
                    <select
                      aria-label={`حالة ${m.fullName}`}
                      value={m.status}
                      onChange={(e) =>
                        setStatusAction.mutate({
                          id: m.id,
                          status: e.target.value as MembershipStatus,
                        })
                      }
                      className="qp-input h-8 min-h-8 w-32 py-0 text-xs"
                    >
                      {(["active", "on_leave", "inactive"] as const).map((s) => (
                        <option key={s} value={s}>
                          {MEMBERSHIP_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <MembershipBadge status={m.status} />
                  ),
              },
              {
                key: "joined",
                label: "الانضمام",
                desktopOnly: true,
                render: (m) => (
                  <span className="text-xs text-muted-foreground">{fullDate(m.joinedAt)}</span>
                ),
              },
              {
                key: "src",
                label: "المصدر",
                desktopOnly: true,
                render: (m) => (
                  <Chip tone={m.source === "roster" ? "success" : "muted"}>
                    {m.source === "roster"
                      ? "الهيكل المنشور"
                      : m.source === "created"
                        ? "أُضيف هنا"
                        : "تجريبي"}
                  </Chip>
                ),
              },
            ]}
            actions={(m) => (
              <div className="inline-flex gap-1">
                <PButton
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`عرض ${m.fullName}`}
                  onClick={() => setView(m)}
                >
                  <Eye className="size-4" />
                </PButton>
                {canManageMember(me, rp, m) && (
                  <>
                    <PButton
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`تعديل ${m.fullName}`}
                      onClick={() => setEdit(m)}
                    >
                      <PencilLine className="size-4" />
                    </PButton>
                    <PButton
                      variant="ghost"
                      size="icon-sm"
                      aria-label={
                        m.status === "archived" ? `استعادة ${m.fullName}` : `أرشفة ${m.fullName}`
                      }
                      onClick={() => setArchive(m)}
                    >
                      {m.status === "archived" ? (
                        <ArchiveRestore className="size-4" />
                      ) : (
                        <Archive className="size-4" />
                      )}
                    </PButton>
                  </>
                )}
              </div>
            )}
          />
          <Pagination
            page={paged.page}
            pages={paged.pages}
            onChange={paged.setPage}
            total={rows.length}
          />
        </>
      )}

      <MemberFormDialog
        member={edit === "new" ? null : edit}
        open={edit !== null}
        onOpenChange={(o) => !o && setEdit(null)}
      />
      {view && <MemberDetailsDialog member={view} onClose={() => setView(null)} />}
      <ImportMembersDialog open={importOpen} onOpenChange={setImportOpen} />
      <ArchiveDialog member={archive} onClose={() => setArchive(null)} />
    </div>
  );
}

function ArchiveDialog({ member, onClose }: { member: Member | null; onClose: () => void }) {
  const restore = member?.status === "archived";
  const act = useAction(
    (m: Member) => services.members.setStatus(m.id, restore ? "active" : "archived"),
    { success: restore ? "استُعيد العضو" : "أُرشف العضو" },
  );
  return (
    <ConfirmDialog
      open={!!member}
      onOpenChange={(o) => !o && onClose()}
      title={restore ? `استعادة ${member?.fullName ?? ""}؟` : `أرشفة ${member?.fullName ?? ""}؟`}
      description={
        restore
          ? "يعود العضو نشطًا ويستطيع الدخول."
          : "يختفي من الدليل ولا يستطيع الدخول. تبقى مهامه وساعاته في السجلات ويمكن استعادته لاحقًا."
      }
      tone={restore ? "primary" : "danger"}
      confirmLabel={restore ? "استعادة" : "أرشفة"}
      loading={act.isPending}
      onConfirm={() => member && act.mutate(member, { onSuccess: onClose })}
    />
  );
}

function MemberDetailsDialog({ member: m, onClose }: { member: Member; onClose: () => void }) {
  const stats = useMemberStats(m.id);
  const { dir } = useDirectory();
  return (
    <PortalDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={m.fullName}
      description={m.position}
      footer={
        <>
          <Link to="/portal/community/$id" params={{ id: m.id }}>
            <PButton variant="secondary">الملف الكامل</PButton>
          </Link>
          <PButton onClick={onClose}>إغلاق</PButton>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <Avatar name={m.fullName} src={m.avatar} size={64} ring="#a88d68" />
          <div className="flex flex-wrap gap-1.5">
            <Chip tone="teal">{ROLE_LABEL[m.role]}</Chip>
            <MembershipBadge status={m.status} />
            {stats.data && <LevelBadge level={stats.data.level} size="sm" />}
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-[13px]">
          {(
            [
              ["البريد", <span dir="ltr">{m.email || "—"}</span>],
              ["الإدارة", dir?.department(m.departmentId)?.name ?? "قيادة المبادرة"],
              ["اللجنة", dir?.committee(m.committeeId)?.name ?? "—"],
              ["عضو منذ", fullDate(m.joinedAt)],
            ] as const
          ).map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {stats.data ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(
              [
                ["المسندة", stats.data.assigned],
                ["المكتملة", stats.data.completed],
                ["المتأخرة", stats.data.overdue],
                ["الإنجاز", `${stats.data.completionRate}%`],
                ["الساعات", stats.data.hours],
                ["النقاط", stats.data.points],
                ["نقاط الشهر", stats.data.monthPoints],
                ["ترتيب الشهر", stats.data.monthRank ?? "—"],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="qp-well p-3 text-center">
                <b className="block text-lg tabular-nums">{typeof v === "number" ? fmt(v) : v}</b>
                <span className="text-[11px] text-muted-foreground">{k}</span>
              </div>
            ))}
          </div>
        ) : (
          <Skeleton className="h-32" />
        )}
      </div>
    </PortalDialog>
  );
}

export function MemberFormDialog({
  member,
  open,
  onOpenChange,
}: {
  member: Member | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { me, rp } = usePerms();
  const { dir } = useDirectory();
  const ids = {
    n: useId(),
    e: useId(),
    g: useId(),
    r: useId(),
    p: useId(),
    d: useId(),
    c: useId(),
    s: useId(),
    j: useId(),
  };
  const org = scopeOf(me.role) === "org";
  const roles = useMemo<Role[]>(() => {
    const allowed = assignableRoles(me, rp);
    const base: Role[] = allowed.length ? allowed : ["member"];
    return member && !base.includes(member.role)
      ? [member.role, ...base]
      : base.includes("member")
        ? base
        : ["member", ...base];
  }, [me, rp, member]);
  const defaults = (): MemberInput => ({
    fullName: member?.fullName ?? "",
    email: member?.email ?? "",
    gender: member?.gender ?? "",
    role: member?.role ?? "member",
    position: member?.position ?? "عضو",
    departmentId:
      member?.departmentId ?? (org ? (dir?.departments[0]?.id ?? "") : (me.departmentId ?? "")),
    committeeId: member?.committeeId ?? "",
    status: member?.status ?? "active",
    joinedAt: member?.joinedAt ?? todayISO(),
  });
  const form = useForm<MemberInput>({
    resolver: zodResolver(memberSchema),
    defaultValues: defaults(),
  });
  const { register, handleSubmit, formState, watch, reset, setValue } = form;
  useEffect(() => {
    if (open) reset(defaults());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, member?.id]);
  const dept = watch("departmentId");
  const committees = (dir?.committees ?? []).filter((c) => c.departmentId === dept);
  const save = useAction(
    (v: MemberInput) => {
      const input: MemberUpsert = {
        fullName: v.fullName,
        email: v.email,
        gender: v.gender === "" ? null : v.gender,
        role: v.role,
        position: v.position,
        departmentId: v.departmentId || null,
        committeeId: v.committeeId || null,
        status: v.status,
        joinedAt: v.joinedAt,
      };
      return member ? services.members.update(member.id, input) : services.members.create(input);
    },
    { success: member ? "حُفظت بيانات العضو" : "أُضيف العضو — سيظهر في الدليل فورًا" },
  );
  const err = formState.errors;
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      dirty={formState.isDirty && !save.isPending}
      title={member ? `تعديل ${member.fullName}` : "إضافة عضو"}
      description="إنشاء الحساب وإرسال دعوة الدخول بالبريد يتم عند ربط الخادم؛ في الوضع التجريبي يُضاف العضو للبيانات مباشرة."
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            loading={save.isPending}
            onClick={() =>
              void handleSubmit((v) => save.mutate(v, { onSuccess: () => onOpenChange(false) }))()
            }
          >
            {member ? "حفظ" : "إضافة"}
          </PButton>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(e) => e.preventDefault()}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <Field label="الاسم الكامل" required htmlFor={ids.n} error={err.fullName?.message}>
          <input
            id={ids.n}
            className="qp-input"
            aria-invalid={!!err.fullName || undefined}
            {...register("fullName")}
          />
        </Field>
        <Field label="البريد الإلكتروني" required htmlFor={ids.e} error={err.email?.message}>
          <input
            id={ids.e}
            type="email"
            dir="ltr"
            className="qp-input text-start"
            aria-invalid={!!err.email || undefined}
            {...register("email")}
          />
        </Field>
        <Field
          label="الدور في البوابة"
          htmlFor={ids.r}
          hint="تحدد الصلاحيات (قابلة للضبط من إعدادات النظام)"
        >
          <select id={ids.r} className="qp-input" {...register("role")}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="المنصب الظاهر" required htmlFor={ids.p} error={err.position?.message}>
          <input
            id={ids.p}
            className="qp-input"
            placeholder="مثال: عضو · لجنة التصاميم"
            {...register("position")}
          />
        </Field>
        <Field label="الإدارة" htmlFor={ids.d}>
          <select
            id={ids.d}
            className="qp-input"
            disabled={!org}
            {...register("departmentId", { onChange: () => setValue("committeeId", "") })}
          >
            {org && <option value="">قيادة المبادرة (بدون إدارة)</option>}
            {(dir?.departments ?? [])
              .filter((d) => org || d.id === me.departmentId)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="اللجنة" htmlFor={ids.c}>
          <select
            id={ids.c}
            className="qp-input"
            disabled={!committees.length}
            {...register("committeeId")}
          >
            <option value="">بدون لجنة</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="حالة العضوية" htmlFor={ids.s}>
          <select id={ids.s} className="qp-input" {...register("status")}>
            {(["active", "on_leave", "inactive", "archived"] as const).map((s) => (
              <option key={s} value={s}>
                {MEMBERSHIP_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="تاريخ الانضمام" required htmlFor={ids.j} error={err.joinedAt?.message}>
          <input id={ids.j} type="date" className="qp-input" {...register("joinedAt")} />
        </Field>
        <Field label="الصيغة (للشهادات والنصوص)" htmlFor={ids.g}>
          <select id={ids.g} className="qp-input" {...register("gender")}>
            <option value="">غير محدد</option>
            <option value="f">مؤنث</option>
            <option value="m">مذكر</option>
          </select>
        </Field>
      </form>
    </PortalDialog>
  );
}

const IMPORT_HEADERS = [
  "fullName",
  "email",
  "role",
  "position",
  "departmentId",
  "committeeId",
  "status",
  "joinedAt",
];

function ImportMembersDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { dir } = useDirectory();
  const [rows, setRows] = useState<MemberUpsert[]>([]);
  const [errors, setErrors] = useState<{ row: number; reason: string }[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [file, setFile] = useState<string>("");
  useEffect(() => {
    if (open) {
      setRows([]);
      setErrors([]);
      setResult(null);
      setFile("");
    }
  }, [open]);
  const run = useAction((r: MemberUpsert[]) => services.members.importMembers(r), {
    success: (r) => `اكتمل الاستيراد: ${r.created} جديد · ${r.updated} محدّث`,
  });

  const template = () =>
    downloadCSV(
      "qamat-members-template.csv",
      toCSV(
        [
          {
            fullName: "اسم العضو",
            email: "name@example.com",
            role: "member",
            position: "عضو",
            departmentId: dir?.departments[0]?.id ?? "",
            committeeId: dir?.committees[0]?.id ?? "",
            status: "active",
            joinedAt: todayISO(),
          },
        ],
        IMPORT_HEADERS.map((k) => ({
          key: k,
          label: k,
          value: (r: Record<string, string>) => r[k] ?? "",
        })),
      ),
    );

  const pick = async (f: File | undefined) => {
    if (!f) return;
    try {
      const table = parseCSV(await readFileAsText(f));
      const [head, ...body] = table;
      if (!head || IMPORT_HEADERS.some((h) => !head.includes(h))) {
        toast.error("الأعمدة غير مطابقة للقالب. نزّل القالب واستخدمه.");
        return;
      }
      const idx = (k: string) => head.indexOf(k);
      const parsed: MemberUpsert[] = [];
      const errs: { row: number; reason: string }[] = [];
      body.forEach((cells, i) => {
        const get = (k: string) => (cells[idx(k)] ?? "").trim();
        const candidate = {
          fullName: get("fullName"),
          email: get("email"),
          gender: "" as const,
          role: (get("role") || "member") as Role,
          position: get("position") || "عضو",
          departmentId: get("departmentId"),
          committeeId: get("committeeId"),
          status: (get("status") || "active") as MembershipStatus,
          joinedAt: get("joinedAt") || todayISO(),
        };
        const check = memberSchema.safeParse(candidate);
        if (!check.success)
          errs.push({ row: i + 2, reason: check.error.issues[0]?.message ?? "غير صالح" });
        else if (candidate.departmentId && !dir?.department(candidate.departmentId))
          errs.push({ row: i + 2, reason: "معرّف الإدارة غير موجود" });
        else
          parsed.push({
            ...candidate,
            gender: null,
            departmentId: candidate.departmentId || null,
            committeeId: candidate.committeeId || null,
          });
      });
      setFile(f.name);
      setRows(parsed);
      setErrors(errs);
      setResult(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="استيراد الأعضاء من CSV"
      description="يُطابق الأعضاء بالبريد: الموجود يُحدَّث، والجديد يُضاف. تحقق من المعاينة قبل التنفيذ."
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إغلاق
          </PButton>
          <PButton
            icon={FileUp}
            disabled={!rows.length || !!result}
            loading={run.isPending}
            onClick={() => run.mutate(rows, { onSuccess: setResult })}
          >
            استيراد {rows.length ? `(${fmt(rows.length)})` : ""}
          </PButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="qp-tap inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">
            <Upload className="size-4" /> اختر ملف CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => void pick(e.target.files?.[0])}
            />
          </label>
          <PButton variant="secondary" onClick={template}>
            تنزيل القالب
          </PButton>
          {file && <span className="text-xs text-muted-foreground">{file}</span>}
        </div>
        <p className="text-xs leading-6 text-muted-foreground">
          الأعمدة: <code dir="ltr">{IMPORT_HEADERS.join(", ")}</code>. معرّفات الإدارات:{" "}
          {(dir?.departments ?? []).map((d) => `${d.id} (${d.name})`).join("، ")}.
        </p>
        {(rows.length > 0 || errors.length > 0) && (
          <div className="grid grid-cols-2 gap-3">
            <div className="qp-well p-3 text-center">
              <b className="block text-xl text-[var(--qp-success)]">{fmt(rows.length)}</b>
              <span className="text-xs text-muted-foreground">صف صالح</span>
            </div>
            <div className="qp-well p-3 text-center">
              <b className="block text-xl text-[var(--qp-danger)]">{fmt(errors.length)}</b>
              <span className="text-xs text-muted-foreground">صف به خطأ</span>
            </div>
          </div>
        )}
        {errors.length > 0 && (
          <ul className="max-h-36 overflow-y-auto rounded-2xl bg-[var(--qp-danger-soft)] p-3 text-xs leading-6 text-[var(--qp-danger)]">
            {errors.map((e) => (
              <li key={e.row}>
                السطر {e.row}: {e.reason}
              </li>
            ))}
          </ul>
        )}
        {rows.length > 0 && (
          <div className="qp-scroll-x max-h-56 overflow-y-auto rounded-2xl border border-[var(--qp-line)]">
            <table className="w-full min-w-[30rem] text-xs">
              <thead className="sticky top-0 bg-[#eef3f1] text-muted-foreground">
                <tr>
                  {["الاسم", "البريد", "الدور", "الإدارة"].map((h) => (
                    <th key={h} className="px-3 py-2 text-start font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 50).map((r) => (
                  <tr key={r.email} className="border-t border-[var(--qp-line)]">
                    <td className="px-3 py-2">{r.fullName}</td>
                    <td className="px-3 py-2" dir="ltr">
                      {r.email}
                    </td>
                    <td className="px-3 py-2">{ROLE_LABEL[r.role] ?? r.role}</td>
                    <td className="px-3 py-2">{dir?.department(r.departmentId)?.name ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {result && (
          <div className="rounded-2xl bg-[var(--qp-success-soft)] p-4 text-[13px] leading-7 text-[var(--qp-success)]">
            أُضيف {fmt(result.created)} وحُدّث {fmt(result.updated)}.
            {result.skipped.length > 0 && (
              <span className="block text-[var(--qp-danger)]">
                تُجوّز {fmt(result.skipped.length)}:{" "}
                {result.skipped
                  .slice(0, 3)
                  .map((s) => `السطر ${s.row} (${s.reason})`)
                  .join("، ")}
              </span>
            )}
          </div>
        )}
      </div>
    </PortalDialog>
  );
}
