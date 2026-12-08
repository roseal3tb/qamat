import { achievements } from "@/data/impactData";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { SectionLabel, WordsReveal } from "../qamat/Reveal";

/** قسم الصفحة الرئيسية: بوابة إلى أرشيف الإنجازات (يعرض أحدث إنجاز تلقائيًا) */
export function ImpactTeaser() {
  const latest = achievements[0];
  if (!latest) return null;

  return (
    <section id="impact" className="border-t border-border py-20 md:py-28">
      <div className="container-q">
        <SectionLabel>إنجازاتنا</SectionLabel>
        <h2 className="mt-6 max-w-[20ch] text-[clamp(1.9rem,4.4vw,3.2rem)] font-semibold leading-[1.2]">
          <WordsReveal text="الأثر لا يُروى فقط، بل يُوثّق" />
        </h2>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10"
        >
          <Link
            to="/impact/$id"
            params={{ id: latest.id }}
            className="group grid overflow-hidden rounded-[2rem] md:grid-cols-[1.1fr_1fr]"
            style={{ backgroundColor: "#19474c", color: "#f2ede2" }}
          >
            <div className="flex flex-col justify-end gap-3 p-6 md:p-9">
              <h3 className="text-3xl font-bold leading-tight md:text-4xl">
                {latest.title}
                <br />
                <span className="text-xl font-medium md:text-2xl">{latest.subtitle}</span>
              </h3>
              <span className="mt-2 font-medium transition-transform group-hover:-translate-x-2">
                افتح القصة ←
              </span>
            </div>
            <div className="relative min-h-[14rem] overflow-hidden md:min-h-[18rem]" style={{ backgroundColor: "#a88d68" }}>
              {latest.cover.slice(0, 2).map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  loading="lazy"
                  className={`absolute w-[50%] rounded-xl shadow-2xl transition-transform duration-700 ${
                    i === 0
                      ? "start-[10%] top-[8%] -rotate-6 group-hover:-rotate-2"
                      : "bottom-[6%] start-[38%] rotate-6 group-hover:rotate-2"
                  }`}
                />
              ))}
            </div>
          </Link>

          <div className="mt-6 text-center">
            <Link
              to="/impact"
              className="inline-flex rounded-full border border-border px-6 py-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              كل الإنجازات
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
