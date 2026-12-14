import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Save, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { MAX_AVATAR_BYTES } from "@/lib/portal/constants";
import { resizeImage } from "@/lib/portal/files";
import { useAction } from "@/lib/portal/queries";
import { services } from "@/lib/portal/services";
import type { Member } from "@/lib/portal/types";
import { profileSchema, type ProfileInput } from "@/lib/portal/validators";
import { PortalDialog } from "../ui/dialog";
import { TagInput } from "../ui/forms";
import { Avatar, Field, PButton } from "../ui/kit";

const LINKS: {
  key: "linkedin" | "x" | "github" | "behance" | "website";
  label: string;
  placeholder: string;
}[] = [
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/…" },
  { key: "x", label: "X", placeholder: "https://x.com/…" },
  { key: "github", label: "GitHub", placeholder: "https://github.com/…" },
  { key: "behance", label: "Behance", placeholder: "https://behance.net/…" },
  { key: "website", label: "موقع شخصي", placeholder: "https://…" },
];

export function EditProfileDialog({
  me,
  open,
  onOpenChange,
}: {
  me: Member;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const ids = { name: useId(), bio: useId(), skills: useId(), interests: useId() };
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState<string | null>(me.avatar);
  const [processing, setProcessing] = useState(false);
  const defaults = (): ProfileInput => ({
    fullName: me.fullName,
    bio: me.bio,
    skills: me.skills,
    interests: me.interests,
    linkedin: me.links.linkedin ?? "",
    x: me.links.x ?? "",
    github: me.links.github ?? "",
    behance: me.links.behance ?? "",
    website: me.links.website ?? "",
  });
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: defaults(),
  });
  const { register, handleSubmit, formState, watch, setValue, reset } = form;
  useEffect(() => {
    if (open) {
      reset(defaults());
      setAvatar(me.avatar);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = useAction(
    (v: ProfileInput) =>
      services.members.updateProfile({
        fullName: v.fullName,
        bio: v.bio,
        skills: v.skills,
        interests: v.interests,
        links: {
          linkedin: v.linkedin,
          x: v.x,
          github: v.github,
          behance: v.behance,
          website: v.website,
        },
        avatar,
      }),
    { success: "حُفظ ملفك الشخصي" },
  );

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("اختر صورة (PNG أو JPG)");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("حجم الصورة أكبر من 4 ميجابايت");
      return;
    }
    setProcessing(true);
    try {
      setAvatar(await resizeImage(file, 256, true));
    } catch {
      toast.error("تعذّرت قراءة الصورة");
    } finally {
      setProcessing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const dirty = formState.isDirty || avatar !== me.avatar;
  const err = formState.errors;
  return (
    <PortalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      dirty={dirty && !save.isPending}
      title="تعديل الملف الشخصي"
      description="البريد والإدارة والمنصب يحدّثها قادة الإدارة. الحقول هنا تخصك أنت."
      footer={
        <>
          <PButton variant="secondary" onClick={() => onOpenChange(false)}>
            إلغاء
          </PButton>
          <PButton
            icon={Save}
            loading={save.isPending}
            disabled={!dirty}
            onClick={() =>
              void handleSubmit((v) => save.mutate(v, { onSuccess: () => onOpenChange(false) }))()
            }
          >
            حفظ التغييرات
          </PButton>
        </>
      }
    >
      <form className="flex flex-col gap-5" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative">
            <Avatar name={watch("fullName") || me.fullName} src={avatar} size={88} ring="#a88d68" />
            {processing && (
              <span className="absolute inset-0 grid place-items-center rounded-full bg-white/70 text-xs">
                …
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <PButton
              variant="secondary"
              size="sm"
              icon={Camera}
              onClick={() => fileRef.current?.click()}
            >
              {avatar ? "تغيير الصورة" : "رفع صورة"}
            </PButton>
            {avatar && (
              <PButton variant="ghost" size="sm" icon={Trash2} onClick={() => setAvatar(null)}>
                إزالة
              </PButton>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="اختيار صورة شخصية"
              onChange={(e) => void pickAvatar(e.target.files?.[0])}
            />
            <p className="w-full text-[11.5px] text-muted-foreground">
              تُقص الصورة مربعة وتُصغّر تلقائيًا. الحد 4 ميجابايت.
            </p>
          </div>
        </div>
        <Field label="الاسم الكامل" required htmlFor={ids.name} error={err.fullName?.message}>
          <input
            id={ids.name}
            className="qp-input"
            aria-invalid={!!err.fullName || undefined}
            {...register("fullName")}
          />
        </Field>
        <Field
          label="نبذة عنك"
          htmlFor={ids.bio}
          error={err.bio?.message}
          hint={`${watch("bio").length}/400`}
        >
          <textarea
            id={ids.bio}
            rows={3}
            maxLength={400}
            className="qp-input"
            placeholder="جملتان عن اهتماماتك وما تحب العمل عليه"
            {...register("bio")}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="المهارات"
            htmlFor={ids.skills}
            hint="اضغط Enter بعد كل مهارة"
            error={err.skills?.message}
          >
            <TagInput
              id={ids.skills}
              value={watch("skills")}
              onChange={(v) => setValue("skills", v, { shouldDirty: true })}
              placeholder="مثل: التصميم، الكتابة"
            />
          </Field>
          <Field
            label="الاهتمامات"
            htmlFor={ids.interests}
            hint="اضغط Enter بعد كل اهتمام"
            error={err.interests?.message}
          >
            <TagInput
              id={ids.interests}
              value={watch("interests")}
              onChange={(v) => setValue("interests", v, { shouldDirty: true })}
              placeholder="مثل: ريادة الأعمال"
            />
          </Field>
        </div>
        <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <legend className="mb-2 text-[13px] font-medium">الروابط المهنية</legend>
          {LINKS.map((l) => (
            <Field key={l.key} label={l.label} error={err[l.key]?.message}>
              <input
                dir="ltr"
                placeholder={l.placeholder}
                className="qp-input text-start"
                aria-invalid={!!err[l.key] || undefined}
                {...register(l.key)}
              />
            </Field>
          ))}
        </fieldset>
      </form>
    </PortalDialog>
  );
}
