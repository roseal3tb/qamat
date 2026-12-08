import type { Media } from "@/data/impactData";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/** رقم يعدّ تصاعديًا عند ظهوره. القيمة الأصلية تُعرض كما هي عند انتهاء العدّ */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setN(value);
      return;
    }
    const c = animate(0, value, {
      duration: 1.5,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => c.stop();
  }, [inView, reduce, value]);

  return (
    <span ref={ref} dir="ltr" className="tabular-nums" aria-label={value.toLocaleString("en-US")}>
      {n.toLocaleString("en-US")}
    </span>
  );
}

/** عرض وسيط (صورة/فيديو) أو إطار «قريبًا» إن لم يتوفر الملف الأصلي بعد */
export function MediaSlot({
  media,
  className = "",
  onOpen,
  pendingLabel = "قريبًا",
}: {
  media: Media;
  className?: string;
  onOpen?: () => void;
  pendingLabel?: string;
}) {
  if (!media.src) {
    return (
      <div
        role="img"
        aria-label={`${media.alt} (قريبًا)`}
        className={`grid place-items-center rounded-2xl border-2 border-dashed border-current/30 p-4 text-center text-sm opacity-70 ${className}`}
      >
        <span>
          <span className="block text-base font-semibold">{pendingLabel}</span>
          {media.alt}
        </span>
      </div>
    );
  }
  if (media.kind === "video") {
    return (
      <video
        src={media.src}
        poster={media.poster}
        controls
        playsInline
        preload="metadata"
        aria-label={media.alt}
        className={`w-full rounded-2xl bg-black/20 object-contain ${className}`}
      />
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`تكبير: ${media.alt}`}
      className="block w-full cursor-zoom-in overflow-hidden rounded-2xl"
    >
      <img src={media.src} alt={media.alt} loading="lazy" className={`w-full object-cover ${className}`} />
    </button>
  );
}

/** نافذة عرض بحجم كامل للصور والفيديو */
export function Lightbox({ media, onClose }: { media: Media | null; onClose: () => void }) {
  return (
    <Dialog open={!!media} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[min(94vw,56rem)] border-ink-border bg-ink p-3 text-ink-foreground">
        <DialogTitle className="sr-only">{media?.alt}</DialogTitle>
        <DialogDescription className="sr-only">عرض مكبّر</DialogDescription>
        {media?.src &&
          (media.kind === "video" ? (
            <video src={media.src} poster={media.poster} controls autoPlay playsInline className="max-h-[80vh] w-full rounded-xl" />
          ) : (
            <img src={media.src} alt={media.alt} className="mx-auto max-h-[80vh] w-auto max-w-full rounded-xl object-contain" />
          ))}
      </DialogContent>
    </Dialog>
  );
}
