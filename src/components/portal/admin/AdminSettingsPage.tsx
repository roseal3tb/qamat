/* إعدادات النظام — الصلاحيات، المستويات، النقاط، القوالب، البيانات، سجل التدقيق */
import { useNavigate } from "@tanstack/react-router";
import {
  Archive,
  Database,
  DatabaseBackup,
  Download,
  FileClock,
  KeyRound,
  Lock,
  Medal,
  MessageSquareText,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { demoToolsEnabled } from "@/lib/portal/config";
import {
  NOTIFICATION_LABEL,
  NOTIFICATION_TYPES,
  PERMISSION_GROUPS,
  PERMISSION_LABEL,
  PRIORITY_LABEL,
  ROLE_DESCRIPTION,
  ROLE_LABEL,
  ROLES,
} from "@/lib/portal/constants";
import { dateTime } from "@/lib/portal/dates";
import { errorMessage } from "@/lib/portal/errors";
import { downloadJSON, readFileAsText, stamp } from "@/lib/portal/files";
import { scopeOf } from "@/lib/portal/permissions";
import { useAction, useAudit, useDirectory } from "@/lib/portal/queries";
import { awardedPoints } from "@/lib/portal/rules";
import { services, type ExportEntity } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import type {
  AuditEntry,
  MessageTemplate,
  Permission,
  PointsRules,
  RankLevel,
  Role,
} from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "../ui/dialog";
import {
  Card,
  Chip,
  Field,
  LevelBadge,
  PButton,
  Pagination,
  Panel,
  SearchField,
  Segmented,
  Select,
  Skeleton,
  fmt,
  usePaged,
} from "../ui/kit";
import { AdminHeader, ExportMenu } from "./shared";

export type AdminSettingsTab = "permissions" | "levels" | "points" | "templates" | "data" | "audit";

export function AdminSettingsPage({ tab }: { tab?: AdminSettingsTab | undefined }) {
  const { can } = usePerms();
  const navigate = useNavigate();
  const tabs = [
    { value: "permissions" as const, label: "الأدوار والصلاحيات", icon: KeyRound, show: true },
    { value: "levels" as const, label: "المستويات", icon: Medal, show: true },
    { value: "points" as const, label: "النقاط", icon: Sparkles, show: true },
    { value: "templates" as const, label: "القوالب", icon: MessageSquareText, show: true },
    {
      value: "data" as const,
      label: "البيانات",
      icon: Database,
      show: can("data.export") || can("data.import"),
    },
    { value: "audit" as const, label: "سجل التدقيق", icon: FileClock, show: can("audit.view") },
  ].filter((t) => t.show);
  const current = tabs.find((t) => t.value === tab)?.value ?? tabs[0]!.value;
  const editable = can("settings.manage");
  return (
    <div>
      <AdminHeader
        title="إعدادات النظام"
        subtitle={
          editable
            ? "تغييرات هذه الصفحة تؤثر على البوابة كاملة وتُسجّل في سجل التدقيق."
            : "عرض للقراءة — التعديل من صلاحية قائد المبادرة."
        }
      />
      <Segmented
        id="settings-tab"
        label="القسم"
        className="mb-5"
        value={current}
        onChange={(t) =>
          void navigate({ to: "/portal/admin/settings", search: { tab: t }, replace: true })
        }
        options={tabs}
      />
      {current === "permissions" && <PermissionsMatrix editable={editable} />}
      {current === "levels" && <LevelsEditor editable={editable} />}
      {current === "points" && <PointsEditor editable={editable} />}
      {current === "templates" && <TemplatesEditor editable={editable} />}
      {current === "data" && <DataTools />}
      {current === "audit" && <AuditLog />}
    </div>
  );
}

function ReadOnlyNote({ editable }: { editable: boolean }) {
  if (editable) return null;
  return (
    <p className="qp-well mb-4 flex items-center gap-2 p-3 text-xs text-muted-foreground">
      <Lock className="size-3.5" /> للقراءة فقط
    </p>
  );
}

function PermissionsMatrix({ editable }: { editable: boolean }) {
  const { settings } = usePerms();
  const [map, setMap] = useState<Record<Role, Permission[]>>(settings.rolePermissions);
  useEffect(() => setMap(settings.rolePermissions), [settings.rolePermissions]);
  const save = useAction(() => services.settings.updateRolePermissions(map), {
    success: "حُفظت الصلاحيات",
  });
  const dirty = JSON.stringify(map) !== JSON.stringify(settings.rolePermissions);
  const toggle = (r: Role, p: Permission) => {
    if (r === "super_admin" || !editable) return;
    const has = map[r].includes(p);
    setMap({ ...map, [r]: has ? map[r].filter((x) => x !== p) : [...map[r], p] });
  };
  return (
    <>
      <ReadOnlyNote editable={editable} />
      <p className="mb-4 text-[13px] leading-7 text-muted-foreground">
        النطاق ثابت لكل دور: قيادة المبادرة على مستوى المبادرة، قادة الإدارات ونوابهم على إداراتهم،
        قادة اللجان على لجانهم. هذه المصفوفة تحدد ما يستطيعه كل دور داخل نطاقه، ويجب أن يطبّقها
        الخادم أيضًا.
      </p>
      <Card className="overflow-hidden p-0">
        <div className="qp-scroll-x">
          <table className="w-full min-w-[52rem] text-[13px]">
            <caption className="sr-only">مصفوفة الصلاحيات</caption>
            <thead className="bg-white/45">
              <tr>
                <th
                  scope="col"
                  className="w-64 px-4 py-3 text-start text-xs font-medium text-muted-foreground"
                >
                  الصلاحية
                </th>
                {ROLES.map((r) => (
                  <th
                    key={r}
                    scope="col"
                    className="px-2 py-3 text-center text-xs font-semibold"
                    title={ROLE_DESCRIPTION[r]}
                  >
                    {ROLE_LABEL[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_GROUPS.map((g) => (
                <Fragment key={g.label}>
                  <tr className="bg-[rgba(168,141,104,0.07)]">
                    <th
                      scope="colgroup"
                      colSpan={ROLES.length + 1}
                      className="px-4 py-2 text-start text-xs font-semibold text-accent-strong"
                    >
                      {g.label}
                    </th>
                  </tr>
                  {g.items.map((p) => (
                    <tr key={p} className="border-t border-[var(--qp-line)]">
                      <th scope="row" className="px-4 py-2.5 text-start font-normal">
                        {PERMISSION_LABEL[p]}
                      </th>
                      {ROLES.map((r) => {
                        const on = r === "super_admin" || map[r].includes(p);
                        return (
                          <td key={r} className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              className="size-4 accent-[var(--qp-teal)] disabled:opacity-60"
                              checked={on}
                              disabled={!editable || r === "super_admin"}
                              onChange={() => toggle(r, p)}
                              aria-label={`${PERMISSION_LABEL[p]} — ${ROLE_LABEL[r]}`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {editable && (
        <div className="mt-4 flex justify-end gap-2">
          <PButton
            variant="secondary"
            disabled={!dirty}
            onClick={() => setMap(settings.rolePermissions)}
          >
            تراجع
          </PButton>
          <PButton
            icon={Save}
            disabled={!dirty}
            loading={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            حفظ الصلاحيات
          </PButton>
        </div>
      )}
    </>
  );
}

function LevelsEditor({ editable }: { editable: boolean }) {
  const { settings } = usePerms();
  const [levels, setLevels] = useState<RankLevel[]>(settings.rankLevels);
  useEffect(() => setLevels(settings.rankLevels), [settings.rankLevels]);
  const save = useAction(() => services.settings.updateRankLevels(levels), {
    success: "حُدّث نظام المستويات — يُعاد حساب مستويات الجميع فورًا",
  });
  const dirty = JSON.stringify(levels) !== JSON.stringify(settings.rankLevels);
  const set = (i: number, patch: Partial<RankLevel>) =>
    setLevels(levels.map((l, j) => (i === j ? { ...l, ...patch } : l)));
  return (
    <Panel
      title="نظام المستويات الخمسة"
      icon={Medal}
      description="نظام تجريبي قابل للتعديل — لا يوجد نظام مستويات معتمد رسميًا في قامات بعد."
    >
      <ReadOnlyNote editable={editable} />
      <ul className="flex flex-col gap-3">
        {levels.map((l, i) => (
          <li
            key={l.id}
            className="qp-well grid grid-cols-1 items-end gap-3 p-3.5 sm:grid-cols-[auto_minmax(0,1fr)_8rem_minmax(0,1.6fr)]"
          >
            <LevelBadge level={l} />
            <Field label="الاسم">
              <input
                className="qp-input"
                value={l.name}
                disabled={!editable}
                maxLength={20}
                onChange={(e) => set(i, { name: e.target.value })}
              />
            </Field>
            <Field label="الحد الأدنى للنقاط">
              <input
                className="qp-input"
                type="number"
                min={0}
                value={l.minPoints}
                disabled={!editable || i === 0}
                onChange={(e) => set(i, { minPoints: Number(e.target.value) })}
              />
            </Field>
            <Field label="الوصف">
              <input
                className="qp-input"
                value={l.description}
                disabled={!editable}
                maxLength={80}
                onChange={(e) => set(i, { description: e.target.value })}
              />
            </Field>
          </li>
        ))}
      </ul>
      {editable && (
        <div className="mt-4 flex justify-end gap-2">
          <PButton
            variant="secondary"
            disabled={!dirty}
            onClick={() => setLevels(settings.rankLevels)}
          >
            تراجع
          </PButton>
          <PButton
            icon={Save}
            disabled={!dirty}
            loading={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            حفظ
          </PButton>
        </div>
      )}
    </Panel>
  );
}

function PointsEditor({ editable }: { editable: boolean }) {
  const { settings } = usePerms();
  const [rules, setRules] = useState<PointsRules>(settings.points);
  useEffect(() => setRules(settings.points), [settings.points]);
  const save = useAction(() => services.settings.updatePoints(rules), {
    success: "حُفظت قواعد النقاط — تنطبق على الاعتمادات القادمة",
  });
  const dirty = JSON.stringify(rules) !== JSON.stringify(settings.points);
  const num = (v: string) => Math.max(0, Math.min(500, Number(v) || 0));
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Panel
        title="قواعد النقاط"
        icon={Sparkles}
        description="النقاط = أساس الأولوية + (الساعات المعتمدة × نقاط الساعة) ± الالتزام بالموعد"
      >
        <ReadOnlyNote editable={editable} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["low", "medium", "high", "urgent"] as const).map((p) => (
            <Field key={p} label={`أولوية ${PRIORITY_LABEL[p]}`}>
              <input
                className="qp-input"
                type="number"
                min={0}
                disabled={!editable}
                value={rules.priorityBase[p]}
                onChange={(e) =>
                  setRules({
                    ...rules,
                    priorityBase: { ...rules.priorityBase, [p]: num(e.target.value) },
                  })
                }
              />
            </Field>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="نقاط لكل ساعة معتمدة">
            <input
              className="qp-input"
              type="number"
              min={0}
              disabled={!editable}
              value={rules.perApprovedHour}
              onChange={(e) => setRules({ ...rules, perApprovedHour: num(e.target.value) })}
            />
          </Field>
          <Field label="مكافأة الالتزام بالموعد">
            <input
              className="qp-input"
              type="number"
              min={0}
              disabled={!editable}
              value={rules.onTimeBonus}
              onChange={(e) => setRules({ ...rules, onTimeBonus: num(e.target.value) })}
            />
          </Field>
          <Field label="خصم التأخير">
            <input
              className="qp-input"
              type="number"
              min={0}
              disabled={!editable}
              value={rules.latePenalty}
              onChange={(e) => setRules({ ...rules, latePenalty: num(e.target.value) })}
            />
          </Field>
        </div>
        {editable && (
          <div className="mt-4 flex justify-end gap-2">
            <PButton
              variant="secondary"
              disabled={!dirty}
              onClick={() => setRules(settings.points)}
            >
              تراجع
            </PButton>
            <PButton
              icon={Save}
              disabled={!dirty}
              loading={save.isPending}
              onClick={() => save.mutate(undefined)}
            >
              حفظ
            </PButton>
          </div>
        )}
      </Panel>
      <Panel title="مثال حي" description="مهمة بأولوية عالية، 4 ساعات معتمدة">
        <dl className="flex flex-col gap-3 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">سُلّمت في الموعد</dt>
            <dd className="font-semibold tabular-nums text-[var(--qp-success)]">
              {fmt(awardedPoints("high", 4, true, rules))} نقطة
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">سُلّمت متأخرة</dt>
            <dd className="font-semibold tabular-nums">
              {fmt(awardedPoints("high", 4, false, rules))} نقطة
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-xs leading-6 text-muted-foreground">
          الساعات المعتمدة يحددها المراجع، وتقدّم العمل لا يدخل في الحساب. يمكن للمراجع تعديل النقاط
          يدويًا عند الحاجة.
        </p>
      </Panel>
    </div>
  );
}

function TemplatesEditor({ editable }: { editable: boolean }) {
  const { settings } = usePerms();
  const [messages, setMessages] = useState<MessageTemplate[]>(settings.messageTemplates);
  const [notifs, setNotifs] = useState(settings.notificationTemplates);
  useEffect(() => {
    setMessages(settings.messageTemplates);
    setNotifs(settings.notificationTemplates);
  }, [settings.messageTemplates, settings.notificationTemplates]);
  const save = useAction(
    () =>
      services.settings.updateTemplates({
        messageTemplates: messages,
        notificationTemplates: notifs,
      }),
    { success: "حُفظت القوالب" },
  );
  const dirty =
    JSON.stringify(messages) !== JSON.stringify(settings.messageTemplates) ||
    JSON.stringify(notifs) !== JSON.stringify(settings.notificationTemplates);
  return (
    <div className="flex flex-col gap-5">
      <ReadOnlyNote editable={editable} />
      <Panel
        title="قوالب الرسائل"
        description="تُستخدم في رسائل البريد عند ربط الخادم. المتغيرات بين { } تُستبدل تلقائيًا."
      >
        <ul className="flex flex-col gap-4">
          {messages.map((t, i) => (
            <li key={t.id} className="qp-well grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
              <Field label="اسم القالب">
                <input
                  className="qp-input"
                  disabled={!editable}
                  value={t.name}
                  onChange={(e) =>
                    setMessages(
                      messages.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                    )
                  }
                />
              </Field>
              <Field label="الموضوع">
                <input
                  className="qp-input"
                  disabled={!editable}
                  value={t.subject}
                  onChange={(e) =>
                    setMessages(
                      messages.map((x, j) => (j === i ? { ...x, subject: e.target.value } : x)),
                    )
                  }
                />
              </Field>
              <Field label="النص" className="md:col-span-2">
                <textarea
                  className="qp-input"
                  rows={2}
                  disabled={!editable}
                  value={t.body}
                  onChange={(e) =>
                    setMessages(
                      messages.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)),
                    )
                  }
                />
              </Field>
              <div className="flex items-center gap-2 md:col-span-2">
                <Chip tone={t.channel === "email" ? "navy" : "teal"}>
                  {t.channel === "email" ? "بريد إلكتروني" : "داخل البوابة"}
                </Chip>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel
        title="قوالب الإشعارات"
        description="العنوان والنص لكل نوع إشعار داخل البوابة. المتغيرات: {task} {member} {points} {hours} {due} {title} {period} {level} {comment}"
      >
        <ul className="flex flex-col gap-2">
          {NOTIFICATION_TYPES.map((t) => (
            <li
              key={t}
              className="grid grid-cols-1 items-end gap-2 border-b border-[var(--qp-line)] pb-3 sm:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)]"
            >
              <span className="pb-3 text-[13px] font-medium">{NOTIFICATION_LABEL[t]}</span>
              <Field label="العنوان">
                <input
                  className="qp-input"
                  disabled={!editable}
                  value={notifs[t].title}
                  onChange={(e) =>
                    setNotifs({ ...notifs, [t]: { ...notifs[t], title: e.target.value } })
                  }
                />
              </Field>
              <Field label="النص">
                <input
                  className="qp-input"
                  disabled={!editable}
                  value={notifs[t].body}
                  onChange={(e) =>
                    setNotifs({ ...notifs, [t]: { ...notifs[t], body: e.target.value } })
                  }
                />
              </Field>
            </li>
          ))}
        </ul>
      </Panel>
      {editable && (
        <div className="flex justify-end gap-2">
          <PButton
            variant="secondary"
            disabled={!dirty}
            onClick={() => {
              setMessages(settings.messageTemplates);
              setNotifs(settings.notificationTemplates);
            }}
          >
            تراجع
          </PButton>
          <PButton
            icon={Save}
            disabled={!dirty}
            loading={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            حفظ القوالب
          </PButton>
        </div>
      )}
    </div>
  );
}

const ENTITIES: { entity: ExportEntity; label: string }[] = [
  { entity: "members", label: "الأعضاء" },
  { entity: "departments", label: "الإدارات" },
  { entity: "tasks", label: "المهام" },
  { entity: "contributions", label: "سجل الساعات والنقاط" },
  { entity: "announcements", label: "الإعلانات" },
  { entity: "recognition", label: "التكريم" },
  { entity: "notifications", label: "الإشعارات" },
];

function DataTools() {
  const { me, can } = usePerms();
  const [restore, setRestore] = useState<unknown>(null);
  const [reset, setReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const org = scopeOf(me.role) === "org";
  const backup = async () => {
    setBusy(true);
    try {
      downloadJSON(`qamat-portal-backup-${stamp()}.json`, await services.settings.exportBackup());
      toast.success("نُزّلت النسخة الاحتياطية");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const pickRestore = async (f: File | undefined) => {
    if (!f) return;
    try {
      setRestore(JSON.parse(await readFileAsText(f)));
    } catch {
      toast.error("الملف ليس JSON صالحًا");
    }
  };
  const doRestore = useAction((d: unknown) => services.settings.restoreBackup(d), {
    success: "استُعيدت النسخة الاحتياطية",
  });
  const doReset = useAction(() => services.settings.resetDemo(), {
    success: "أُعيدت البيانات التجريبية لحالتها الأولى",
  });
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {can("data.export") && (
        <Panel
          title="تصدير البيانات"
          icon={Download}
          description={org ? "CSV لفتحه في Excel، أو JSON للتكامل." : "يشمل بيانات إدارتك فقط."}
        >
          <ul className="flex flex-col gap-2">
            {ENTITIES.map((e) => (
              <li
                key={e.entity}
                className="flex items-center justify-between gap-3 border-b border-[var(--qp-line)] py-2 last:border-0"
              >
                <span className="text-[13.5px]">{e.label}</span>
                <ExportMenu entity={e.entity} label="تصدير" />
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="flex flex-col gap-5">
        {can("data.export") && org && (
          <Panel
            title="نسخة احتياطية كاملة"
            icon={DatabaseBackup}
            description="ملف JSON بكل بيانات البوابة (دون كلمات المرور). في الخادم: نسخ احتياطي مجدول لقاعدة البيانات."
          >
            <PButton icon={Archive} loading={busy} onClick={() => void backup()}>
              تنزيل النسخة الاحتياطية
            </PButton>
          </Panel>
        )}
        {can("data.import") && (
          <Panel
            title="الاستيراد والاستعادة"
            icon={Upload}
            description="استعادة نسخة احتياطية تستبدل كل البيانات الحالية. لاستيراد أعضاء من CSV استخدم صفحة الأعضاء."
          >
            <label className="qp-tap inline-flex h-11 w-fit cursor-pointer items-center gap-2 rounded-full border border-[var(--qp-line-strong)] bg-white/70 px-5 text-sm font-medium">
              <Upload className="size-4" /> اختيار ملف نسخة احتياطية
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => void pickRestore(e.target.files?.[0])}
              />
            </label>
          </Panel>
        )}
        {demoToolsEnabled && (
          <Panel
            title="بيانات العرض التجريبي"
            icon={RotateCcw}
            description="متاح في بيئة التطوير فقط."
          >
            <PButton variant="secondary" icon={RotateCcw} onClick={() => setReset(true)}>
              إعادة تعيين البيانات التجريبية
            </PButton>
          </Panel>
        )}
      </div>
      <ConfirmDialog
        open={restore !== null}
        onOpenChange={(o) => !o && setRestore(null)}
        title="استعادة النسخة الاحتياطية؟"
        description="ستُستبدل كل بيانات البوابة الحالية ببيانات الملف. يُنصح بتنزيل نسخة احتياطية أولًا."
        tone="danger"
        confirmLabel="استعادة"
        loading={doRestore.isPending}
        onConfirm={() => doRestore.mutate(restore, { onSuccess: () => setRestore(null) })}
      />
      <ConfirmDialog
        open={reset}
        onOpenChange={setReset}
        title="إعادة تعيين البيانات التجريبية؟"
        description="تُحذف كل التغييرات وتعود البيانات لحالتها الأولى."
        tone="danger"
        confirmLabel="إعادة التعيين"
        loading={doReset.isPending}
        onConfirm={() => doReset.mutate(undefined, { onSuccess: () => setReset(false) })}
      />
    </div>
  );
}

const ENTITY_LABEL: Record<AuditEntry["entity"], string> = {
  member: "الأعضاء",
  department: "الإدارات",
  committee: "اللجان",
  task: "المهام",
  announcement: "الإعلانات",
  recognition: "التكريم",
  settings: "الإعدادات",
  auth: "الدخول",
  data: "البيانات",
};

function AuditLog() {
  const q = useAudit();
  const { dir } = useDirectory();
  const [search, setSearch] = useState("");
  const [entity, setEntity] = useState<AuditEntry["entity"] | "all">("all");
  const rows = useMemo(
    () =>
      (q.data ?? []).filter(
        (a) =>
          (entity === "all" || a.entity === entity) &&
          (!search.trim() ||
            a.summary.includes(search.trim()) ||
            (dir?.member(a.actorId)?.fullName.includes(search.trim()) ?? false)),
      ),
    [q.data, entity, search, dir],
  );
  const paged = usePaged(rows, 20, `${entity}|${search}`);
  return (
    <>
      <Card className="mb-4 flex flex-wrap gap-2.5 p-3">
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="ابحث في السجل أو باسم المنفّذ"
          className="min-w-[14rem] flex-1"
        />
        <Select
          label="النوع"
          value={entity}
          onChange={(v) => setEntity(v as AuditEntry["entity"] | "all")}
          className="w-44"
          options={[
            { value: "all", label: "كل الأنواع" },
            ...(Object.keys(ENTITY_LABEL) as AuditEntry["entity"][]).map((k) => ({
              value: k,
              label: ENTITY_LABEL[k],
            })),
          ]}
        />
      </Card>
      {!q.data ? (
        <Skeleton className="h-96" />
      ) : (
        <Card className="overflow-hidden p-0">
          <ul>
            {paged.slice.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-start gap-x-4 gap-y-1 border-b border-[var(--qp-line)] px-4 py-3 last:border-0"
              >
                <span className="w-40 shrink-0 text-xs tabular-nums text-muted-foreground">
                  {dateTime(a.at)}
                </span>
                <span className="min-w-0 flex-1 text-[13px]">
                  <b className="font-medium">{dir?.member(a.actorId)?.fullName ?? "النظام"}</b> ·{" "}
                  {a.summary}
                </span>
                <Chip tone={a.entity === "settings" || a.entity === "data" ? "gold" : "muted"}>
                  {ENTITY_LABEL[a.entity]}
                </Chip>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Pagination
        page={paged.page}
        pages={paged.pages}
        onChange={paged.setPage}
        total={rows.length}
      />
      <p className="mt-3 text-xs text-muted-foreground">
        السجل التجريبي يحفظ آخر 800 حدث. في الخادم يُحفظ سجل التدقيق كاملًا ولا يُعدّل.
      </p>
    </>
  );
}
