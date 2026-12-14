import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { brand } from "@/data/qamatData";
import { QamatMark, Rise } from "../ui/kit";

/** صفحات الدخول: لوحة هوية قامات + بطاقة النموذج */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="qp-root grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden p-4 lg:block">
        <div className="qp-hero sticky top-4 flex h-[calc(100dvh-2rem)] flex-col justify-between overflow-hidden p-10">
          <div className="qp-hero-grid" aria-hidden />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-16 -start-10 size-[26rem] opacity-[0.16]"
          >
            <QamatMark gold className="size-full" />
          </div>
          <a
            href="/"
            className="relative inline-flex w-fit items-center gap-2 text-[13px] text-[rgba(242,237,226,0.75)] transition-colors hover:text-white"
          >
            <ArrowRight className="size-4" aria-hidden />
            موقع قامات
          </a>
          <div className="relative max-w-md">
            <QamatMark gold className="mb-7 size-20" />
            <span className="mb-4 inline-flex items-center gap-2 text-[12px] font-semibold text-[#c9ab7e]">
              <span className="inline-block h-px w-8 bg-[#c9ab7e]" />
              بوابة الأعضاء
            </span>
            <h1 className="text-[clamp(2rem,3.2vw,2.75rem)] font-semibold leading-[1.3] text-[#f7f4ed]">
              مكانك بين <span className="text-[#c9ab7e]">صُنّاع الأثر</span>
            </h1>
            <p className="mt-4 text-[15px] leading-8 text-[rgba(242,237,226,0.75)]">
              مهامك، وساعات مساهمتك، وأثرك في قامات — في مكان واحد.
            </p>
          </div>
          <p className="relative text-xs text-[rgba(242,237,226,0.55)]">{brand.tagline}</p>
        </div>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between lg:hidden">
          <Link to="/" className="flex items-center gap-2.5" aria-label="موقع قامات">
            <QamatMark className="size-10 text-primary" />
            <span className="text-sm font-semibold">بوابة الأعضاء</span>
          </Link>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-primary"
          >
            <ArrowRight className="size-4" /> الموقع
          </a>
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <Rise className="w-full max-w-[26rem]">{children}</Rise>
        </div>
        <p className="text-center text-[11.5px] text-muted-foreground">
          © {new Date().getFullYear()} قامات · جميع الحقوق محفوظة
        </p>
      </main>
      <Toaster dir="rtl" position="top-center" closeButton />
    </div>
  );
}

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode | undefined;
  children: ReactNode;
}) {
  return (
    <div className="qp-card p-6 sm:p-8">
      <h2 className="text-[1.5rem] font-semibold leading-9">{title}</h2>
      {subtitle && <p className="mt-1.5 text-sm leading-7 text-muted-foreground">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}
