import { achievements } from "@/data/impactData";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { Reveal } from "../qamat/Reveal";

interface ImpactIndexProps {
  variant?: "page" | "home";
}

export function ImpactIndex({ variant = "page" }: ImpactIndexProps) {
  const isHome = variant === "home";
  const Heading = isHome ? motion.h2 : motion.h1;
  const reduce = useReducedMotion();
  const list = achievements;

  return (
    <section
      id="impact"
      className={isHome ? "border-t border-border py-16 md:py-20" : "pb-24"}
    >
      <div className="container-q">
        <section
          className={`surface-dark qamat-hero px-6 ${
            isHome ? "py-10 md:px-12 md:py-16" : "py-12 md:px-14 md:py-20"
          }`}
          aria-labelledby="impact-heading"
        >
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="label-q"
          >
            <span className="inline-block h-px w-8 bg-accent" />
            أرشيف الأثر
          </motion.p>
          <Heading
            initial={reduce ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            id="impact-heading"
            className="mt-5 text-[clamp(2rem,5.2vw,4.25rem)] font-bold leading-[1.08] tracking-tight"
          >
            إنجازات قامات
          </Heading>
          <div
            className={`${isHome ? "mt-6" : "mt-8"} grid gap-4 md:grid-cols-2 md:items-end`}
          >
            <p className="max-w-[24ch] text-xl font-semibold leading-snug text-accent md:text-2xl">
              الأثر لا يُروى فقط، بل يُوثّق.
            </p>
            <p className="max-w-[56ch] leading-loose text-muted-foreground">
              في قامات، تتحول الأفكار إلى تجارب حقيقية وإنجازات وفرص. هنا نوثّق ما صنعناه كما حدث
              فعلًا: من الفكرة الأولى حتى النتيجة.
            </p>
          </div>
        </section>


        <div className={`${isHome ? "mt-6" : "mt-7"} space-y-4`}>
          {list.map((a) => (
            <Reveal key={a.id}>
              <Link
                to="/impact/$id"
                params={{ id: a.id }}
                className="group grid overflow-hidden rounded-[1.25rem] bg-primary text-primary-foreground md:grid-cols-[1.1fr_1fr]"
                style={{ color: "#f2ede2", backgroundColor: "#19474c" }}
              >
                <div className="flex flex-col justify-end gap-3 p-5 md:p-7">
                  <h2 className="text-2xl font-bold leading-tight md:text-4xl">
                    {a.title}
                    <br />
                    <span className="text-xl font-medium md:text-3xl">{a.subtitle}</span>
                  </h2>
                  <span className="mt-2 inline-flex items-center gap-2 font-medium transition-transform group-hover:-translate-x-2">
                    افتح القصة ←
                  </span>
                </div>
                <div className="relative min-h-[12rem] overflow-hidden bg-[#a88d68] md:min-h-[18rem]">
                  {a.cover.slice(0, 2).map((src, i) => (
                    <img
                      key={src}
                      src={src}
                      alt=""
                      loading="lazy"
                      className={`absolute w-[58%] rounded-xl shadow-2xl transition-transform duration-700 ${
                        i === 0
                          ? "start-[10%] top-[8%] -rotate-6 group-hover:-rotate-2 group-hover:-translate-y-2"
                          : "bottom-[6%] start-[38%] rotate-6 group-hover:rotate-2"
                      }`}
                    />
                  ))}
                </div>
              </Link>
            </Reveal>
          ))}
          {list.length === 0 && (
            <div className="rounded-3xl border-2 border-dashed border-border p-10 text-muted-foreground">
              لا توجد إنجازات منشورة في هذا التصنيف بعد. سنضيفها هنا فور توثيقها.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
