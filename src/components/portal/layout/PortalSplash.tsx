import { QamatMark } from "../ui/kit";

/** شاشة التحميل الأولى للبوابة */
export function PortalSplash() {
  return (
    <div
      className="grid min-h-dvh place-items-center"
      role="status"
      aria-label="جارٍ تحميل البوابة"
    >
      <div className="flex flex-col items-center gap-5">
        <QamatMark className="size-16 animate-pulse text-primary" />
        <span className="qamat-gold-line block w-24" aria-hidden />
        <span className="text-[13px] text-muted-foreground">بوابة أعضاء قامات</span>
      </div>
    </div>
  );
}
