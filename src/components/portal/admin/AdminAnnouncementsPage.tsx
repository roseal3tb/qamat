/* إدارة الإعلانات — مسودات، نشر، جدولة، جمهور مستهدف، معاينة، ورسائل إدارية */
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Archive,
  CalendarClock,
  Eye,
  FilePen,
  Megaphone,
  MessageSquareWarning,
  PencilLine,
  Pin,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { ROLE_LABEL } from "@/lib/portal/constants";
import { dateTime, relativeTime } from "@/lib/portal/dates";
import { scopeOf } from "@/lib/portal/permissions";
import { useAction, useAnnouncementsManage, useDirectory } from "@/lib/portal/queries";
import { services, type AnnouncementUpsert } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementStatus,
  Role,
} from "@/lib/portal/types";
import { announcementSchema, type AnnouncementInput } from "@/lib/portal/validators";
import { cn } from "@/lib/utils";
import { ConfirmDialog, PortalDialog } from "../ui/dialog";
import {
  Card,
  Chip,
  DemoBadge,
  EmptyState,
  ErrorState,
  Field,
  PButton,
  Segmented,
  Skeleton,
  fmt,
} from "../ui/kit";
import { AdminHeader } from "./shared";

const STATUS: Record<
  AnnouncementStatus,
  { label: string; tone: "teal" | "gold" | "muted" | "navy" }
> = {
  published: { label: "منشور", tone: "teal" },
  scheduled: { label: "مجدول", tone: "gold" },
  draft: { label: "مسودة", tone: "navy" },
  archived: { label: "مؤرشف", tone: "muted" },
};
const LEADER_ROLES: Role[] = [
  "committee_leader",
  "dept_deputy",
  "dept_leader",
  "admin",
  "super_admin",
];

export function AdminAnnouncementsPage() {
  const q = useAnnouncementsManage();
  const { dir } = useDirectory();
  const [filter, setFilter] = useState<AnnouncementStatus | "all">("all");
  const [edit, setEdit] = useState<Announcement | "new" | null>(null);
  const [preview, setPreview] = useState<Announcement | null>(null);
  const [confirm, setConfirm] = useState<{ a: Announcement; kind: "archive" | "delete" } | null>(
    null,
  );
  const [message, setMessage] = useState(false);
  const archive = useAction((id: string) => services.announcements.archive(id), {
    success: "أُرشف الإعلان",
  });
  const remove = useAction((id: string) => services.announcements.remove(id), {
    success: "حُذف الإعلان",
  });
  const list = (q.data ?? []).filter((a) => filter === "all" || a.status === filter);
  const audienceText = (aud: AnnouncementAudience) =>
    aud.kind === "all"
      ? "كل الأعضاء"
      : aud.kind === "departments"
        ? aud.departmentIds.map((d) => dir?.department(d)?.name ?? d).join("، ")
        : aud.roles.map((r) => ROLE_LABEL[r]).join("، ");

  return (
    <div>
      <AdminHeader
        title="الإعلانات"
        subtitle="الإعلانات المنشورة تظهر في الرئيسية وتصل إشعاراتها للجمهور المستهدف."
        actions={
          <>
            <PButton
              variant="secondary"
              icon={MessageSquareWarning}
              onClick={() => setMessage(true)}
            >
              رسالة إدارية
            </PButton>
            <PButton icon={Plus} onClick={() => setEdit("new")}>
              إعلان جديد
            </PButton>
          </>
        }
      />
      <Segmented
        id="ann-filter"
        label="الحالة"
        className="mb-4"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "الكل", count: q.data?.length },
          ...(["published", "scheduled", "draft", "archived"] as const).map((s) => ({
            value: s,
            label: STATUS[s].label,
            count: q.data?.filter((a) => a.status === s).length,
          })),
        ]}
      />
      {q.isError ? (
        <ErrorState onRetry={() => void q.refetch()} />
      ) : q.isPending ? (
        <Skeleton className="h-80" />
      ) : list.length === 0 ? (
        <Card className="p-2">
          <EmptyState
            icon={Megaphone}
            title="لا إعلانات هنا"
            action={
              <PButton size="sm" icon={Plus} onClick={() => setEdit("new")}>
                إعلان جديد
              </PButton>
            }
          />
        </Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {list.map((a) => (
            <li key={a.id} className="qp-card flex flex-col gap-3 p-5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Chip tone={STATUS[a.status].tone} dot>
                  {STATUS[a.status].label}
                </Chip>
                {a.pinned && (
                  <Chip tone="gold" icon={Pin}>
                    مثبّت
                  </Chip>
                )}
                {a.source === "demo" && <DemoBadge />}
              </div>
              <div>
                <h3 className="text-[15px] font-semibold leading-7">{a.title}</h3>
                <p className="mt-1 line-clamp-3 text-[13px] leading-7 text-muted-foreground">
                  {a.body}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">الجمهور</dt>
                  <dd className="mt-0.5 truncate font-medium">{audienceText(a.audience)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">
                    {a.status === "scheduled"
                      ? "موعد النشر"
                      : a.status === "published"
                        ? "نُشر"
                        : "آخر تعديل"}
                  </dt>
                  <dd className="mt-0.5 font-medium">
                    {a.status === "scheduled" && a.publishAt
                      ? dateTime(a.publishAt)
                      : a.publishedAt
                        ? relativeTime(a.publishedAt)
                        : relativeTime(a.updatedAt)}
                  </dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-1.5 border-t border-[var(--qp-line)] pt-3">
                <PButton size="sm" variant="ghost" icon={Eye} onClick={() => setPreview(a)}>
                  معاينة
                </PButton>
                {a.status !== "archived" && (
                  <PButton size="sm" variant="ghost" icon={PencilLine} onClick={() => setEdit(a)}>
                    تعديل
                  </PButton>
                )}
                {a.status === "published" && (
                  <PButton
                    size="sm"
                    variant="ghost"
                    icon={Archive}
                    onClick={() => setConfirm({ a, kind: "archive" })}
                  >
                    أرشفة
                  </PButton>
                )}
                {(a.status === "draft" || a.status === "scheduled") && (
                  <PButton
                    size="sm"
                    variant="ghost"
                    icon={Trash2}
                    onClick={() => setConfirm({ a, kind: "delete" })}
                  >
                    حذف
                  </PButton>
                )}
                <span className="ms-auto self-center text-[11px] text-muted-foreground">
                  {dir?.member(a.authorId)?.fullName}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <AnnouncementEditor
        announcement={edit === "new" ? null : edit}
        open={edit !== null}
        onOpenChange={(o) => !o && setEdit(null)}
      />
      <PortalDialog
        open={!!preview}
        onOpenChange={(o) => !o && setPreview(null)}
        title="معاينة الإعلان"
        footer={<PButton onClick={() => setPreview(null)}>إغلاق</PButton>}
      >
        {preview && (
          <PreviewCard
            title={preview.title}
            body={preview.body}
            pinned={preview.pinned}
            author={dir?.member(preview.authorId)?.fullName ?? ""}
          />
        )}
      </PortalDialog>
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm?.kind === "delete" ? "حذف الإعلان؟" : "أرشفة الإعلان؟"}
        description={
          confirm?.kind === "delete" ? "لن يمكن استرجاعه." : "يختفي من الرئيسية ويبقى في السجل."
        }
        tone={confirm?.kind === "delete" ? "danger" : "primary"}
        confirmLabel={confirm?.kind === "delete" ? "حذف" : "أرشفة"}
        loading={archive.isPending || remove.isPending}
        onConfirm={() =>
          confirm &&
          (confirm.kind === "delete" ? remove : archive).mutate(confirm.a.id, {
            onSuccess: () => setConfirm(null),
          })
        }
      />
      <AdminMessageDialog open={message} onOpenChange={setMessage} />
    </div>
  );
}

function PreviewCard({
  title,
  body,
  pinned,
  author,
}: {
  title: string;
  body: string;
  pinned: boolean;
  author: string;
}) {
  return (
    <div className="qp-well p-4">
      <span className="flex items-center gap-2">
        {pinned && <Pin className="size-3.5 text-accent-strong" />}
        <b className="text-[15px]">{title || "عنوان الإعلان"}</b>
      </span>
      <p className="mt-2 whitespace-pre-line text-[13.5px] leading-7 text-foreground/90">
        {body || "نص الإعلان يظهر هنا…"}
      </p>
      <span className="mt-3 block text-[11px] text-muted-foreground">{author} · الآن</span>
    </div>
  );
}

function AudienceFields({
  kind,
  departmentIds,
  roles,
  onChange,
  error,
}: {
  kind: AnnouncementAudience["kind"];
  departmentIds: string[];
  roles: string[];
  onChange: (
    patch: Partial<{
      audienceKind: AnnouncementAudience["kind"];
      departmentIds: string[];
      roles: string[];
    }>,
  ) => void;
  error?: string | undefined;
}) {
  const { me } = usePerms();
  const { dir } = useDirectory();
  const org = scopeOf(me.role) === "org";
  const toggle = (arr: string[], v: string) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-[13px] font-medium">الجمهور المستهدف</legend>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "كل الأعضاء"],
            ["departments", "إدارات محددة"],
            ["roles", "أدوار محددة"],
          ] as const
        )
          .filter(([v]) => org || v === "departments")
          .map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={kind === v}
              onClick={() => onChange({ audienceKind: v })}
              className={cn(
                "h-9 rounded-full border px-4 text-[13px] transition-colors",
                kind === v
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-[var(--qp-line)] bg-white/60",
              )}
            >
              {label}
            </button>
          ))}
      </div>
      {kind === "departments" && (
        <div className="flex flex-wrap gap-2">
          {(dir?.departments ?? [])
            .filter((d) => org || d.id === me.departmentId)
            .map((d) => (
              <label
                key={d.id}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs",
                  departmentIds.includes(d.id)
                    ? "border-primary bg-[var(--qp-teal-soft)]"
                    : "border-[var(--qp-line)] bg-white/50",
                )}
              >
                <input
                  type="checkbox"
                  className="size-3.5 accent-[var(--qp-teal)]"
                  checked={departmentIds.includes(d.id)}
                  onChange={() => onChange({ departmentIds: toggle(departmentIds, d.id) })}
                />
                {d.name}
              </label>
            ))}
        </div>
      )}
      {kind === "roles" && (
        <div className="flex flex-wrap gap-2">
          {(["member", ...LEADER_ROLES] as Role[]).map((r) => (
            <label
              key={r}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs",
                roles.includes(r)
                  ? "border-primary bg-[var(--qp-teal-soft)]"
                  : "border-[var(--qp-line)] bg-white/50",
              )}
            >
              <input
                type="checkbox"
                className="size-3.5 accent-[var(--qp-teal)]"
                checked={roles.includes(r)}
                onChange={() => onChange({ roles: toggle(roles, r) })}
              />
              {ROLE_LABEL[r]}
            </label>
          ))}
        </div>
      )}
      {error && <p className="text-xs text-[var(--qp-danger)]">{error}</p>}
    </fieldset>
  );
}

function localInput(ts: string | null): string {
  if (!ts) return "";
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function AnnouncementEditor({
  announcement: a,
  open,
  onOpenChange,
}: {
  announcement: Announcement | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { me } = usePerms();
  const ids = { t: useId(), b: useId(), s: useId() };
  const org = scopeOf(me.role) === "org";
  const [mode, setMode] = useState<"draft" | "now" | "schedule">("now");
  const defaults = (): AnnouncementInput => ({
    title: a?.title ?? "",
    body: a?.body ?? "",
    audienceKind: a?.audience.kind ?? (org ? "all" : "departments"),
    departmentIds:
      a?.audience.departmentIds ?? (org ? [] : me.departmentId ? [me.departmentId] : []),
    roles: a?.audience.roles ?? [],
    pinned: a?.pinned ?? false,
    publishAt: localInput(a?.publishAt ?? null),
  });
  const form = useForm<AnnouncementInput>({
    resolver: zodResolver(announcementSchema),
    defaultValues: defaults(),
  });
  useEffect(() => {
    if (open) {
      form.reset(defaults());
      setMode(a?.status === "draft" ? "draft" : a?.status === "scheduled" ? "schedule" : "now");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, a?.id]);
  const save = useAction(
    (input: AnnouncementUpsert) => services.announcements.save(a?.id ?? null, input),
    {
      success: (r) =>
        r.status === "published"
          ? "نُشر الإعلان وأُشعر الجمهور"
          : r.status === "scheduled"
            ? "جُدول الإعلان"
            : "حُفظت المسودة",
    },
  );
  const v = form.watch();
  const err = form.formState.errors;
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const submit = form.handleSubmit((x) => {
    if (mode === "schedule" && (!x.publishAt || new Date(x.publishAt).getTime() <= Date.now()))
      return setScheduleError("اختر وقتًا في المستقبل");
    setScheduleError(null);
    save.mutate(
      {
        title: x.title,
        body: x.body,
        audience: {
          kind: x.audienceKind,
          departmentIds: x.audienceKind === "departments" ? x.departmentIds : [],
          roles: x.audienceKind === "roles" ? (x.roles as Role[]) : [],
        },
        pinned: x.pinned,
        publish:
          mode === "draft" ? "draft" : mode === "now" ? "now" : new Date(x.publishAt).toISOString(),
      },
      { onSuccess: () => onOpenChange(false) },
    );
  });
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      dirty={form.formState.isDirty && !save.isPending}
      title={a ? "تعديل الإعلان" : "إعلان جديد"}
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            icon={mode === "draft" ? FilePen : mode === "now" ? Send : CalendarClock}
            loading={save.isPending}
            onClick={() => void submit()}
          >
            {mode === "draft"
              ? "حفظ كمسودة"
              : mode === "now"
                ? a?.status === "published"
                  ? "حفظ التعديل"
                  : "نشر الآن"
                : "جدولة"}
          </PButton>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-4">
          <Field label="العنوان" required htmlFor={ids.t} error={err.title?.message}>
            <input id={ids.t} className="qp-input" maxLength={120} {...form.register("title")} />
          </Field>
          <Field
            label="النص"
            required
            htmlFor={ids.b}
            error={err.body?.message}
            hint={`${fmt(v.body.length)}/3000`}
          >
            <textarea
              id={ids.b}
              rows={7}
              className="qp-input"
              maxLength={3000}
              {...form.register("body")}
            />
          </Field>
          <AudienceFields
            kind={v.audienceKind}
            departmentIds={v.departmentIds}
            roles={v.roles}
            error={err.departmentIds?.message ?? err.roles?.message}
            onChange={(p) => {
              if (p.audienceKind)
                form.setValue("audienceKind", p.audienceKind, { shouldDirty: true });
              if (p.departmentIds)
                form.setValue("departmentIds", p.departmentIds, { shouldDirty: true });
              if (p.roles) form.setValue("roles", p.roles, { shouldDirty: true });
            }}
          />
          <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
            <input
              type="checkbox"
              className="size-4 accent-[var(--qp-teal)]"
              {...form.register("pinned")}
            />{" "}
            تثبيت في أعلى الإعلانات
          </label>
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium">النشر</legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["now", "الآن", Send],
                  ["schedule", "جدولة", CalendarClock],
                  ["draft", "مسودة", FilePen],
                ] as const
              ).map(([m, label, Icon]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={cn(
                    "qp-tap flex flex-col items-center gap-1 rounded-2xl border p-3 text-[13px]",
                    mode === m
                      ? "border-primary bg-[var(--qp-teal-soft)] text-primary"
                      : "border-[var(--qp-line)] bg-white/50",
                  )}
                >
                  <Icon className="size-4" /> {label}
                </button>
              ))}
            </div>
            {mode === "schedule" && (
              <Field
                label="موعد النشر"
                htmlFor={ids.s}
                className="mt-3"
                error={scheduleError ?? undefined}
                hint="يُنشر تلقائيًا في موعده (محاكاة مهمة مجدولة في الخادم)"
              >
                <input
                  id={ids.s}
                  type="datetime-local"
                  className="qp-input"
                  {...form.register("publishAt")}
                />
              </Field>
            )}
          </fieldset>
        </form>
        <div>
          <h3 className="mb-2 text-xs font-medium text-muted-foreground">
            معاينة كما يراها الأعضاء
          </h3>
          <PreviewCard title={v.title} body={v.body} pinned={v.pinned} author={me.fullName} />
        </div>
      </div>
    </PortalDialog>
  );
}

function AdminMessageDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { me } = usePerms();
  const org = scopeOf(me.role) === "org";
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [aud, setAud] = useState<{
    audienceKind: AnnouncementAudience["kind"];
    departmentIds: string[];
    roles: string[];
  }>({
    audienceKind: org ? "all" : "departments",
    departmentIds: org ? [] : me.departmentId ? [me.departmentId] : [],
    roles: [],
  });
  useEffect(() => {
    if (open) {
      setTitle("");
      setBody("");
    }
  }, [open]);
  const send = useAction(
    () =>
      services.settings.sendAdminMessage({
        title,
        body,
        audience: {
          kind: aud.audienceKind,
          departmentIds: aud.departmentIds,
          roles: aud.roles as Role[],
        },
      }),
    { success: (n) => `أُرسلت الرسالة إلى ${fmt(n)} عضو` },
  );
  const valid =
    title.trim().length >= 3 &&
    body.trim().length >= 3 &&
    (aud.audienceKind !== "departments" || aud.departmentIds.length > 0) &&
    (aud.audienceKind !== "roles" || aud.roles.length > 0);
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      dirty={!!title || !!body}
      title="رسالة إدارية"
      description="تصل كإشعار داخل البوابة فقط (دون إعلان عام). البريد الإلكتروني يُفعّل مع الخادم."
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            icon={Send}
            disabled={!valid}
            loading={send.isPending}
            onClick={() => send.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
          >
            إرسال
          </PButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="العنوان" required>
          <input
            className="qp-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
          />
        </Field>
        <Field label="الرسالة" required>
          <textarea
            className="qp-input"
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={500}
          />
        </Field>
        <AudienceFields
          kind={aud.audienceKind}
          departmentIds={aud.departmentIds}
          roles={aud.roles}
          onChange={(p) => setAud({ ...aud, ...p })}
        />
      </div>
    </PortalDialog>
  );
}
