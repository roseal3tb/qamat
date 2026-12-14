/* إنشاء مهمة أو تعديلها — للقادة ضمن نطاقهم */
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { Save, Send, UserRound, Users } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { PRIORITY_LABEL } from "@/lib/portal/constants";
import { addDays, todayISO } from "@/lib/portal/dates";
import { canCreateTaskIn, scopeOf } from "@/lib/portal/permissions";
import { useAction, useDirectory } from "@/lib/portal/queries";
import { defaultTaskPoints } from "@/lib/portal/rules";
import { services } from "@/lib/portal/services";
import { usePerms } from "@/lib/portal/session";
import type { Attachment, Priority, Task } from "@/lib/portal/types";
import { taskSchema, type TaskInput } from "@/lib/portal/validators";
import { cn } from "@/lib/utils";
import { PortalDialog } from "../ui/dialog";
import { FilePicker, MemberPicker } from "../ui/forms";
import { Field, PButton } from "../ui/kit";

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  defaults,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  task?: Task | undefined;
  defaults?:
    | {
        departmentId?: string | undefined;
        committeeId?: string | null | undefined;
        assigneeId?: string | undefined;
      }
    | undefined;
}) {
  const { me, rp, settings } = usePerms();
  const { dir } = useDirectory();
  const navigate = useNavigate();
  const ids = {
    title: useId(),
    desc: useId(),
    dept: useId(),
    com: useId(),
    dl: useId(),
    pr: useId(),
    hr: useId(),
    pt: useId(),
    seats: useId(),
  };
  const editing = !!task;
  const pointsTouched = useRef(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  const scope = scopeOf(me.role);
  const allowedDepts = useMemo(
    () => (dir?.departments ?? []).filter((d) => scope === "org" || d.id === me.departmentId),
    [dir, scope, me.departmentId],
  );

  const initial = (): TaskInput => {
    const departmentId =
      task?.departmentId ?? defaults?.departmentId ?? me.departmentId ?? allowedDepts[0]?.id ?? "";
    const committeeId =
      task?.committeeId ??
      defaults?.committeeId ??
      (scope === "committee" ? me.committeeId : null) ??
      "";
    return {
      title: task?.title ?? "",
      description: task?.description ?? "",
      departmentId,
      committeeId,
      mode: task && task.assigneeId === null ? "open" : "members",
      assigneeIds: task?.assigneeId
        ? [task.assigneeId]
        : defaults?.assigneeId
          ? [defaults.assigneeId]
          : [],
      seats: task?.seats ?? 2,
      deadline: task?.deadline ?? addDays(todayISO(), 7),
      priority: task?.priority ?? "medium",
      estimatedHours: task?.estimatedHours ?? 2,
      points: task?.points ?? defaultTaskPoints("medium", 2, settings.points),
    };
  };

  const form = useForm<TaskInput>({ resolver: zodResolver(taskSchema), defaultValues: initial() });
  const { register, handleSubmit, watch, setValue, formState, reset } = form;

  useEffect(() => {
    if (open) {
      reset(initial());
      setAttachments(task?.attachments ?? []);
      pointsTouched.current = editing;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task?.id]);

  const priority = watch("priority");
  const hours = watch("estimatedHours");
  const departmentId = watch("departmentId");
  const committeeId = watch("committeeId");
  const mode = watch("mode");
  const assigneeIds = watch("assigneeIds");

  useEffect(() => {
    if (!pointsTouched.current && Number.isFinite(hours))
      setValue("points", defaultTaskPoints(priority as Priority, hours, settings.points));
  }, [priority, hours, settings.points, setValue]);

  const committees = (dir?.committees ?? []).filter((c) => c.departmentId === departmentId);
  const candidates = (dir?.members ?? []).filter(
    (m) =>
      m.departmentId === departmentId &&
      (m.status === "active" || m.status === "on_leave") &&
      (!committeeId ||
        m.committeeId === committeeId ||
        m.role === "dept_leader" ||
        m.role === "dept_deputy"),
  );

  const create = useAction(
    (input: Parameters<typeof services.tasks.create>[0]) => services.tasks.create(input),
    {
      success: (r) => (r.length > 1 ? `أُنشئت ${r.length} مهام وأُرسلت للأعضاء` : "أُنشئت المهمة"),
    },
  );
  const update = useAction(
    (input: { id: string; data: Parameters<typeof services.tasks.update>[1] }) =>
      services.tasks.update(input.id, input.data),
    {
      success: "حُفظت التعديلات",
    },
  );

  const onSubmit = handleSubmit((v) => {
    if (!canCreateTaskIn(me, rp, v.departmentId, v.committeeId || null) && !editing) return;
    if (editing && task) {
      update.mutate(
        {
          id: task.id,
          data: {
            title: v.title,
            description: v.description,
            deadline: v.deadline,
            priority: v.priority,
            estimatedHours: v.estimatedHours,
            points: v.points,
            assigneeId: task.assigneeId === null ? null : (v.assigneeIds[0] ?? task.assigneeId),
            committeeId: v.committeeId || null,
          },
        },
        { onSuccess: () => onOpenChange(false) },
      );
      return;
    }
    create.mutate(
      {
        title: v.title,
        description: v.description,
        departmentId: v.departmentId,
        committeeId: v.committeeId || null,
        assigneeIds: v.mode === "open" ? [] : v.assigneeIds,
        seats: v.mode === "open" ? v.seats : null,
        deadline: v.deadline,
        priority: v.priority,
        estimatedHours: v.estimatedHours,
        points: v.points,
        attachments,
      },
      {
        onSuccess: (r) => {
          onOpenChange(false);
          if (r.length === 1) void navigate({ to: "/portal/tasks/$id", params: { id: r[0]! } });
        },
      },
    );
  });

  const busy = create.isPending || update.isPending;
  const err = formState.errors;
  const lockDept = scope !== "org" || editing;
  const lockCommittee = scope === "committee";

  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      dirty={formState.isDirty && !busy}
      title={editing ? "تعديل المهمة" : "مهمة جديدة"}
      description={
        editing
          ? "التعديلات تظهر للعضو فورًا، ويُسجَّل كل تغيير في سجل المهمة."
          : "أسند المهمة لأعضاء محددين، أو افتحها للاستلام داخل الإدارة أو اللجنة."
      }
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton icon={editing ? Save : Send} loading={busy} onClick={() => void onSubmit()}>
            {editing ? "حفظ التعديلات" : "إنشاء وإرسال"}
          </PButton>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="عنوان المهمة"
          required
          htmlFor={ids.title}
          error={err.title?.message}
          className="sm:col-span-2"
        >
          <input
            id={ids.title}
            className="qp-input"
            aria-invalid={!!err.title || undefined}
            placeholder="مثال: تصميم إعلان البرنامج"
            {...register("title")}
          />
        </Field>
        <Field
          label="الوصف"
          htmlFor={ids.desc}
          error={err.description?.message}
          className="sm:col-span-2"
          hint="ما المطلوب تحديدًا؟ وما شكل التسليم المتوقع؟"
        >
          <textarea id={ids.desc} className="qp-input" rows={4} {...register("description")} />
        </Field>

        <Field label="الإدارة" required htmlFor={ids.dept} error={err.departmentId?.message}>
          <select
            id={ids.dept}
            className="qp-input"
            disabled={lockDept}
            {...register("departmentId", {
              onChange: () => {
                setValue("committeeId", "");
                setValue("assigneeIds", []);
              },
            })}
          >
            {allowedDepts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="اللجنة"
          htmlFor={ids.com}
          hint={committees.length ? undefined : "لا توجد لجان في هذه الإدارة"}
        >
          <select
            id={ids.com}
            className="qp-input"
            disabled={lockCommittee || !committees.length}
            {...register("committeeId", { onChange: () => setValue("assigneeIds", []) })}
          >
            <option value="">كل الإدارة</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>

        {!editing && (
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-[13px] font-medium">طريقة الإسناد</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  ["members", "أعضاء محددون", "مهمة مستقلة لكل عضو تختاره", UserRound],
                  [
                    "open",
                    "مفتوحة للاستلام",
                    "يستلمها أعضاء الإدارة/اللجنة حتى تكتمل المقاعد",
                    Users,
                  ],
                ] as const
              ).map(([value, label, hint, Icon]) => (
                <label
                  key={value}
                  className={cn(
                    "qp-tap flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors",
                    mode === value
                      ? "border-primary bg-[var(--qp-teal-soft)]"
                      : "border-[var(--qp-line)] bg-white/50 hover:bg-white/80",
                  )}
                >
                  <input type="radio" value={value} className="sr-only" {...register("mode")} />
                  <Icon
                    className={cn(
                      "mt-0.5 size-5",
                      mode === value ? "text-primary" : "text-muted-foreground",
                    )}
                  />
                  <span>
                    <b className="block text-[13.5px]">{label}</b>
                    <span className="text-xs text-muted-foreground">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {mode === "members" && !(editing && task?.assigneeId === null) && (
          <Field
            label={editing ? "المكلّف (إعادة إسناد)" : "الأعضاء المكلّفون"}
            required
            error={err.assigneeIds?.message}
            className="sm:col-span-2"
          >
            <MemberPicker
              label="اختيار الأعضاء"
              members={candidates}
              value={assigneeIds}
              multiple={!editing}
              invalid={!!err.assigneeIds}
              onChange={(v) =>
                setValue("assigneeIds", v, {
                  shouldValidate: formState.isSubmitted,
                  shouldDirty: true,
                })
              }
            />
          </Field>
        )}
        {mode === "open" && !editing && (
          <Field label="عدد المقاعد" htmlFor={ids.seats} error={err.seats?.message}>
            <input
              id={ids.seats}
              type="number"
              min={1}
              max={30}
              className="qp-input"
              {...register("seats", { valueAsNumber: true })}
            />
          </Field>
        )}

        <Field label="الموعد النهائي" required htmlFor={ids.dl} error={err.deadline?.message}>
          <input
            id={ids.dl}
            type="date"
            min={todayISO()}
            className="qp-input"
            {...register("deadline")}
          />
        </Field>
        <Field label="الأولوية" htmlFor={ids.pr}>
          <select id={ids.pr} className="qp-input" {...register("priority")}>
            {(["low", "medium", "high", "urgent"] as const).map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="الساعات المقدّرة"
          htmlFor={ids.hr}
          error={err.estimatedHours?.message}
          hint="تقدير للجهد — الساعات المعتمدة تُحدد عند المراجعة"
        >
          <input
            id={ids.hr}
            type="number"
            step={0.5}
            min={0.5}
            className="qp-input"
            {...register("estimatedHours", { valueAsNumber: true })}
          />
        </Field>
        <Field
          label="النقاط المتوقعة"
          htmlFor={ids.pt}
          error={err.points?.message}
          hint="تُحسب تلقائيًا من قواعد النقاط، ويمكن تعديلها"
        >
          <input
            id={ids.pt}
            type="number"
            min={0}
            className="qp-input"
            {...register("points", {
              valueAsNumber: true,
              onChange: () => (pointsTouched.current = true),
            })}
          />
        </Field>
        {!editing && (
          <Field label="مرفقات توضيحية" className="sm:col-span-2">
            <FilePicker value={attachments} onChange={setAttachments} max={4} />
          </Field>
        )}
      </form>
    </PortalDialog>
  );
}
