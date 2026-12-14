/* =========================================================================
   شهادة التميز — بهوية قامات فقط
   • متميزو نوفمبر 2026 (الرسميون): نفس تصميم الشهادة المنشورة في الموقع (public/c.jpg)
   • بقية الشهور: نفس اللغة البصرية مرسومة برمجيًا (الشهر والاسم والصفة ديناميكية)
   ========================================================================= */
import { Check, Download, Link2, Linkedin, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CERT_BG } from "@/data/certBg";
import { downloadBlob } from "@/lib/portal/files";
import type { RecognitionEntry, RecognitionPeriod } from "@/lib/portal/types";
import { PButton, Skeleton } from "../ui/kit";

const W = 1600;
const H = 900;
const FONT = "'IBM Plex Sans Arabic', sans-serif";
const TEAL = "#19474C";
const GOLD = "#A88D68";
const OFFICIAL_MONTH = "2026-11";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function ensureFonts() {
  try {
    await Promise.all([
      document.fonts.load(`700 52px ${FONT}`),
      document.fonts.load(`400 24px ${FONT}`),
      document.fonts.load(`600 30px ${FONT}`),
    ]);
  } catch {
    // الخط الاحتياطي يكفي
  }
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  max: number,
) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${FONT}`;
    if (ctx.measureText(text).width <= max) break;
    s -= 2;
  } while (s > 18);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

async function renderCertificate(
  entry: RecognitionEntry,
  period: RecognitionPeriod,
  scale = 1,
): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const canvas = document.createElement("canvas");
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // الشهادة الرسمية المنشورة: نفس خلفية الموقع ونفس موضع الاسم
  if (period.origin === "official" && period.month === OFFICIAL_MONTH) {
    const bg = await loadImage(CERT_BG);
    ctx.drawImage(bg, 0, 0, W, H);
    ctx.fillStyle = TEAL;
    fitText(ctx, entry.name, 700, 52, 900);
    ctx.fillText(entry.name, 800, 574);
    return canvas;
  }

  // الخلفية الورقية
  ctx.fillStyle = "#f7f4ed";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 50, W * 0.5, H * 0.42, 700);
  glow.addColorStop(0, "rgba(168,141,104,0.10)");
  glow.addColorStop(1, "rgba(168,141,104,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // الشعار باهتًا في الخلفية
  try {
    const logo = await loadImage("/logo.png");
    ctx.globalAlpha = 0.05;
    ctx.drawImage(logo, W / 2 - 330, 150, 660, 660);
    ctx.globalAlpha = 1;
    ctx.drawImage(logo, W / 2 - 48, 52, 96, 96);
  } catch {
    // بدون شعار
  }

  // الإطار المزدوج والزوايا الذهبية
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = "rgba(25,71,76,0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  for (const [x, y, dx, dy] of [
    [60, 60, 1, 1],
    [W - 60, 60, -1, 1],
    [60, H - 60, 1, -1],
    [W - 60, H - 60, -1, -1],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 50);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * 50, y);
    ctx.stroke();
  }

  const line = (y: number, half: number) => {
    const g = ctx.createLinearGradient(W / 2 - half, 0, W / 2 + half, 0);
    g.addColorStop(0, "rgba(168,141,104,0)");
    g.addColorStop(0.5, "rgba(168,141,104,0.9)");
    g.addColorStop(1, "rgba(168,141,104,0)");
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - half, y);
    ctx.lineTo(W / 2 + half, y);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.save();
    ctx.translate(W / 2, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  };

  ctx.fillStyle = TEAL;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText("مبادرة قامات", W / 2, 178);
  ctx.fillStyle = GOLD;
  ctx.font = `500 15px ${FONT}`;
  ctx.fillText("QAMAT INITIATIVE", W / 2, 206);

  ctx.fillStyle = GOLD;
  ctx.font = `500 22px ${FONT}`;
  ctx.fillText(
    entry.kind === "department" || entry.kind === "committee" ? "شهادة تميّز جماعي" : "شهادة تميّز",
    W / 2,
    262,
  );
  ctx.fillStyle = TEAL;
  ctx.font = `700 74px ${FONT}`;
  ctx.fillText(
    entry.kind === "department"
      ? "الإدارة المتميزة"
      : entry.kind === "committee"
        ? "اللجنة المتميزة"
        : "قامة الشهر",
    W / 2,
    336,
  );
  line(392, 260);
  ctx.fillStyle = "#2c4a48";
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText(`متميزو شهر ${period.label}`, W / 2, 440);
  ctx.fillStyle = GOLD;
  ctx.font = `500 22px ${FONT}`;
  ctx.fillText("تُمنح هذه الشهادة إلى", W / 2, 498);

  ctx.fillStyle = TEAL;
  fitText(ctx, entry.name, 700, 60, 1000);
  ctx.fillText(entry.name, W / 2, 566);
  ctx.fillStyle = "#5b6d6b";
  fitText(ctx, entry.title, 500, 24, 900);
  ctx.fillText(entry.title, W / 2, 616);
  line(656, 300);

  ctx.fillStyle = "#2c4a48";
  ctx.font = `400 23px ${FONT}`;
  const text = entry.citation || "تقديرًا لأثرٍ لا يُنسى وحضورٍ صنع فرقًا";
  wrap(ctx, text, 1000).forEach((l, i) => ctx.fillText(l, W / 2, 712 + i * 38));

  // الختم والرمز
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(150, H - 150, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(150, H - 150, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = TEAL;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText("قامة", 150, H - 150);

  ctx.textAlign = "left";
  ctx.direction = "ltr";
  ctx.fillStyle = "#5b6d6b";
  ctx.font = `500 17px ${FONT}`;
  ctx.fillText(`@QamatInitiative`, W - 330, H - 92);
  ctx.textAlign = "right";
  ctx.fillText(entry.certificateCode, W - 100, H - 92);
  if (period.origin === "demo") {
    ctx.textAlign = "center";
    ctx.direction = "rtl";
    ctx.fillStyle = "rgba(138,113,80,0.75)";
    ctx.font = `500 16px ${FONT}`;
    ctx.fillText("نسخة تجريبية من بوابة الأعضاء — ليست شهادة رسمية", W / 2, H - 58);
  }
  return canvas;
}

export function CertificatePreview({
  entry,
  period,
}: {
  entry: RecognitionEntry;
  period: RecognitionPeriod;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    let alive = true;
    setSrc(null);
    renderCertificate(entry, period, 0.75)
      .then((c) => alive && setSrc(c.toDataURL("image/jpeg", 0.9)))
      .catch(() => alive && setSrc(""));
    return () => {
      alive = false;
    };
  }, [entry, period]);

  const url =
    typeof window !== "undefined" ? `${window.location.origin}/portal/recognition/${entry.id}` : "";
  const shareText = `ضمن متميزي شهر ${period.label} في مبادرة قامات 🌿 #قامات`;

  const download = async () => {
    setBusy(true);
    try {
      const canvas = await renderCertificate(entry, period, 2);
      const blob: Blob = await new Promise((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/png"),
      );
      const name = `شهادة-قامات-${period.label}-${entry.name}.png`.replace(/\s+/g, "-");
      const file = new File([blob], name, { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (nav.canShare?.({ files: [file] }) && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
        try {
          await navigator.share({ files: [file], title: "شهادة تميز قامات" });
          return;
        } catch (e) {
          if ((e as { name?: string }).name === "AbortError") return;
        }
      }
      downloadBlob(name, blob);
      toast.success("نُزّلت الشهادة");
    } catch {
      toast.error("تعذّر تجهيز الشهادة، حاول مرة أخرى");
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("نُسخ الرابط");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("تعذّر النسخ");
    }
  };
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-2xl border border-[var(--qp-line)] bg-white shadow-[var(--shadow-soft)]">
        {src ? (
          <img
            src={src}
            alt={`شهادة تميز ${entry.name} — ${period.label}`}
            className="block h-auto w-full"
          />
        ) : src === "" ? (
          <p className="p-10 text-center text-sm text-muted-foreground">تعذّر عرض الشهادة</p>
        ) : (
          <Skeleton className="aspect-[16/9] rounded-none" />
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <PButton icon={Download} loading={busy} onClick={() => void download()}>
          تحميل الشهادة
        </PButton>
        <PButton
          variant="secondary"
          size="icon"
          aria-label="مشاركة على X"
          onClick={() =>
            open(
              `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`,
            )
          }
        >
          <span className="text-sm font-bold">X</span>
        </PButton>
        <PButton
          variant="secondary"
          size="icon"
          aria-label="مشاركة على LinkedIn"
          onClick={() =>
            open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`)
          }
        >
          <Linkedin className="size-[18px]" />
        </PButton>
        <PButton
          variant="secondary"
          size="icon"
          aria-label="نسخ الرابط"
          onClick={() => void copy()}
        >
          {copied ? (
            <Check className="size-[18px] text-primary" />
          ) : (
            <Link2 className="size-[18px]" />
          )}
        </PButton>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <PButton
            variant="secondary"
            size="icon"
            aria-label="مشاركة"
            onClick={() =>
              void navigator
                .share({ title: "شهادة تميز قامات", text: shareText, url })
                .catch(() => {})
            }
          >
            <Share2 className="size-[18px]" />
          </PButton>
        )}
      </div>
      <p className="text-center text-[11.5px] text-muted-foreground">
        رابط المشاركة يفتح داخل بوابة الأعضاء (يتطلب تسجيل الدخول). رمز الشهادة:{" "}
        <span dir="ltr">{entry.certificateCode}</span>
      </p>
    </div>
  );
}
