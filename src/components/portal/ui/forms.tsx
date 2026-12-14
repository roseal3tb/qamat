/* عناصر نماذج مركّبة: وسوم، اختيار أعضاء، رفع ملفات مع معاينة */
import { Check, FileText, ImageIcon, Paperclip, Plus, Search, Trash2, X } from "lucide-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { MAX_ATTACHMENT_BYTES } from "@/lib/portal/constants";
import { errorMessage } from "@/lib/portal/errors";
import { formatBytes } from "@/lib/portal/files";
import { services } from "@/lib/portal/services";
import type { Attachment, Member } from "@/lib/portal/types";
import { cn } from "@/lib/utils";
import { Avatar } from "./kit";

export function TagInput({
  value,
  onChange,
  placeholder,
  max = 15,
  id,
  invalid,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  max?: number | undefined;
  id?: string | undefined;
  invalid?: boolean | undefined;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim().replace(/[،,]$/, "");
    if (!t) return;
    if (value.includes(t)) return setDraft("");
    if (value.length >= max) return toast.error(`الحد الأقصى ${max}`);
    onChange([...value, t.slice(0, 40)]);
    setDraft("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === "،") {
      e.preventDefault();
      add();
    } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
  };
  return (
    <div
      className="qp-input flex min-h-[2.9rem] flex-wrap items-center gap-1.5 py-1.5"
      aria-invalid={invalid || undefined}
      onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}
    >
      {value.map((t) => (
        <span
          key={t}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--qp-teal-soft)] px-2.5 py-1 text-xs text-primary"
        >
          {t}
          <button
            type="button"
            aria-label={`حذف ${t}`}
            onClick={() => onChange(value.filter((x) => x !== t))}
            className="rounded-full p-0.5 hover:bg-black/5"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKey}
        onBlur={add}
        placeholder={value.length ? "" : placeholder}
        className="min-w-[8rem] flex-1 bg-transparent py-1 text-sm outline-none"
      />
    </div>
  );
}

/** اختيار عضو أو أكثر مع بحث — يعمل بلوحة المفاتيح */
export function MemberPicker({
  members,
  value,
  onChange,
  multiple = true,
  placeholder = "ابحث بالاسم",
  invalid,
  label,
}: {
  members: Member[];
  value: string[];
  onChange: (ids: string[]) => void;
  multiple?: boolean | undefined;
  placeholder?: string | undefined;
  invalid?: boolean | undefined;
  label: string;
}) {
  const [q, setQ] = useState("");
  const id = useId();
  const list = useMemo(
    () =>
      members.filter(
        (m) => !q.trim() || m.fullName.includes(q.trim()) || m.position.includes(q.trim()),
      ),
    [members, q],
  );
  const toggle = (mid: string) => {
    if (!multiple) return onChange(value[0] === mid ? [] : [mid]);
    onChange(value.includes(mid) ? value.filter((x) => x !== mid) : [...value, mid]);
  };
  return (
    <div className={cn("qp-well overflow-hidden", invalid && "border-[var(--qp-danger)]")}>
      <div className="relative border-b border-[var(--qp-line)]">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          id={id}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="h-11 w-full bg-transparent ps-9 pe-3 text-sm outline-none"
        />
      </div>
      {multiple && value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--qp-line)] p-2">
          {value.map((mid) => {
            const m = members.find((x) => x.id === mid);
            return m ? (
              <button
                key={mid}
                type="button"
                onClick={() => toggle(mid)}
                className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs text-primary-foreground"
                aria-label={`إزالة ${m.fullName}`}
              >
                {m.fullName}
                <X className="size-3" />
              </button>
            ) : null;
          })}
        </div>
      )}
      <ul
        role="listbox"
        aria-label={label}
        aria-multiselectable={multiple}
        className="max-h-56 overflow-y-auto p-1.5"
      >
        {list.length === 0 && (
          <li className="px-3 py-6 text-center text-xs text-muted-foreground">لا توجد نتائج</li>
        )}
        {list.map((m) => {
          const on = value.includes(m.id);
          return (
            <li key={m.id} role="option" aria-selected={on}>
              <button
                type="button"
                onClick={() => toggle(m.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors",
                  on ? "bg-[var(--qp-teal-soft)]" : "hover:bg-white/70",
                )}
              >
                <Avatar name={m.fullName} src={m.avatar} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{m.fullName}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {m.position}
                  </span>
                </span>
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-md border",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-[var(--qp-line-strong)]",
                  )}
                  aria-hidden
                >
                  {on && <Check className="size-3.5" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** اختيار ملفات مع معاينة (الصور مصغّرة) — الرفع الفعلي نقطة تكامل مع الخادم */
export function FilePicker({
  value,
  onChange,
  max = 5,
  accept,
}: {
  value: Attachment[];
  onChange: (v: Attachment[]) => void;
  max?: number | undefined;
  accept?: string | undefined;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = max - value.length;
    if (room <= 0) {
      toast.error(`الحد الأقصى ${max} ملفات`);
      return;
    }
    setBusy(true);
    const out: Attachment[] = [];
    for (const f of Array.from(files).slice(0, room)) {
      if (f.size > MAX_ATTACHMENT_BYTES) {
        toast.error(`«${f.name}» أكبر من 10 ميجابايت`);
        continue;
      }
      try {
        out.push(await services.tasks.upload(f));
      } catch (e) {
        toast.error(errorMessage(e));
      }
    }
    setBusy(false);
    onChange([...value, ...out]);
    if (ref.current) ref.current.value = "";
  };
  return (
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void pick(e.dataTransfer.files);
        }}
        className={cn(
          "qp-tap flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed px-4 py-5 text-center transition-colors",
          drag
            ? "border-accent bg-[var(--qp-gold-soft)]"
            : "border-[var(--qp-line-strong)] bg-white/40 hover:bg-white/70",
        )}
        disabled={busy}
      >
        <span className="grid size-10 place-items-center rounded-full bg-[var(--qp-teal-soft)] text-primary">
          {busy ? <Paperclip className="size-5 animate-pulse" /> : <Plus className="size-5" />}
        </span>
        <span className="text-sm font-medium">
          {busy ? "جارٍ تجهيز الملفات…" : "اختر ملفات أو اسحبها هنا"}
        </span>
        <span className="text-[11px] text-muted-foreground">
          حتى {max} ملفات · 10 ميجابايت للملف
        </span>
      </button>
      <input
        ref={ref}
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => void pick(e.target.files)}
        aria-label="اختيار ملفات"
      />
      {value.length > 0 && (
        <AttachmentList
          items={value}
          onRemove={(id) => onChange(value.filter((a) => a.id !== id))}
        />
      )}
    </div>
  );
}

export function AttachmentList({
  items,
  onRemove,
}: {
  items: Attachment[];
  onRemove?: ((id: string) => void) | undefined;
}) {
  const [preview, setPreview] = useState<Attachment | null>(null);
  return (
    <>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((a) => (
          <li key={a.id} className="qp-well flex items-center gap-3 p-2">
            <button
              type="button"
              onClick={() =>
                a.previewUrl ? setPreview(a) : toast.info("معاينة هذا النوع متاحة بعد ربط التخزين")
              }
              className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-muted-foreground"
              aria-label={`معاينة ${a.name}`}
            >
              {a.previewUrl ? (
                <img src={a.previewUrl} alt="" className="size-full object-cover" />
              ) : a.type.startsWith("image/") ? (
                <ImageIcon className="size-5" />
              ) : (
                <FileText className="size-5" />
              )}
            </button>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium" dir="auto">
                {a.name}
              </span>
              <span className="block text-[11px] text-muted-foreground">{formatBytes(a.size)}</span>
            </span>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(a.id)}
                aria-label={`حذف ${a.name}`}
                className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--qp-danger-soft)] hover:text-[var(--qp-danger)]"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {preview?.previewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={preview.name}
          className="fixed inset-0 z-[80] grid place-items-center bg-[rgba(14,34,38,0.8)] p-4"
          onClick={() => setPreview(null)}
          onKeyDown={(e) => e.key === "Escape" && setPreview(null)}
          tabIndex={-1}
        >
          <img
            src={preview.previewUrl}
            alt={preview.name}
            className="max-h-[85dvh] max-w-full rounded-2xl shadow-2xl"
          />
          <button
            type="button"
            className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-white text-foreground"
            aria-label="إغلاق المعاينة"
            autoFocus
          >
            <X className="size-5" />
          </button>
        </div>
      )}
    </>
  );
}
