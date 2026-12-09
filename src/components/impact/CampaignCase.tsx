import { categoryLabel, type Achievement, type Media } from "@/data/impactData";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { useRef, useState } from "react";
import { Reveal, WordsReveal } from "../qamat/Reveal";
import { CountUp, Lightbox, MediaSlot } from "./primitives";

/** حواف الفاتورة المسنّنة */
const zig = `polygon(0 0,100% 0,100% calc(100% - 14px),${Array.from({ length: 20 }, (_, i) => `${100 - (i + 1) * 5}% ${i % 2 === 0 ? "100%" : "calc(100% - 14px)"}`).join(",")},0 calc(100% - 14px))`;

function Receipt({ r }: { r: NonNullable<Achievement["receipt"]> }) {
  const reduce = useReducedMotion();
  const step = reduce ? 0 : 0.7;
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <motion.div
        initial={reduce ? false : { y: -60, opacity: 0, rotate: -1.5 }}
        animate={{ y: 0, opacity: 1, rotate: -1.5 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        className="bg-[#f7f4ed] px-7 pb-12 pt-7 text-[#1d3a38] shadow-2xl"
        style={{ clipPath: zig }}
      >
        <p className="border-b-2 border-dashed border-[#1d3a3866] pb-3 text-center text-xl font-bold">{r.heading}</p>
        {r.lines.map(([k, v], i) => (
          <motion.div
            key={k}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1 + i * step, duration: 0.5 }}
            className="flex items-baseline justify-between gap-4 border-b border-dotted border-[#1d3a3855] py-3"
          >
            <span>{k}</span>
            <b dir="ltr" className="text-[#19474c]">{v}</b>
          </motion.div>
        ))}
        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 + r.lines.length * step }}
          className="mt-4 text-center text-sm opacity-70"
        >
          {r.footer}
        </motion.p>
      </motion.div>
      <motion.span
        initial={reduce ? false : { opacity: 0, scale: 1.8, rotate: -20 }}
        animate={{ opacity: 1, scale: 1, rotate: -9 }}
        transition={{ delay: 1.8 + r.lines.length * step, type: "spring", stiffness: 260, damping: 16 }}
        className="absolute -bottom-2 start-2 rounded-lg border-[3px] border-[#a88d68] bg-[#19474c]/90 px-4 py-1 text-lg font-bold text-[#c9ab7e]"
      >
        اكتملت الحكاية
      </motion.span>
    </div>
  );
}

export function CampaignCase({ a }: { a: Achievement }) {
  const [zoom, setZoom] = useState<Media | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 65%", "end 60%"] });
  const line = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  return (
    <div className="pb-8">
      {/* الافتتاحية: الفاتورة هي الخطّاف */}
      <div className="container-q">
        <section className={`surface-dark qamat-hero grid gap-12 px-6 py-14 md:px-14 md:py-20 lg:items-center ${a.receipt ? "lg:grid-cols-[1.2fr_1fr]" : ""}`}>
          <div>
            <Link to="/impact" className="label-q">← كل الإنجازات</Link>
            <h1 className="mt-6 text-[clamp(2.6rem,8vw,5.5rem)] font-bold leading-[1]">{a.title}</h1>
            <p className="mt-2 text-[clamp(1.3rem,3vw,2.2rem)] font-medium text-accent">{a.subtitle}</p>
            <p className="mt-8 max-w-[58ch] leading-loose text-muted-foreground">{a.description}</p>
            <p className="mt-6 text-sm font-semibold text-accent">{categoryLabel(a.category)} · {a.department}</p>
          </div>
          {a.receipt && <Receipt r={a.receipt} />}
        </section>
      </div>

      {/* الفصول */}
      <section className="container-q mt-24" aria-label="مراحل الحملة">
        <div ref={track} className="relative">
          <div aria-hidden="true" className="absolute inset-y-0 end-3 hidden w-px bg-border md:block">
            <motion.div style={{ scaleY: line, transformOrigin: "top" }} className="h-full w-full bg-accent-strong" />
          </div>
          {a.stages?.map((s, i) => (
            <Reveal key={s.title}>
              <article className="grid items-center gap-8 border-t border-border py-14 md:grid-cols-2 md:gap-16 md:pe-14 md:py-20">
                <div className={i % 2 ? "md:order-2" : ""}>
                  <p className="text-sm font-semibold text-accent-strong">الفصل {i + 1}</p>
                  <h2 className="mt-2 text-3xl font-bold leading-tight md:text-5xl">{s.title}</h2>
                  <p className="mt-5 max-w-[48ch] leading-loose text-muted-foreground">{s.text}</p>
                  {s.highlight && <p className="mt-6 text-5xl font-bold text-accent-strong md:text-7xl">{s.highlight}</p>}
                </div>
                <div className="rounded-3xl bg-primary p-3 md:p-4">
                  <MediaSlot media={s.media} className="max-h-[34rem]" onOpen={() => setZoom(s.media)} />
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* الأرقام */}
      {a.stats && (
        <section id="stats" className="container-q mt-24 scroll-mt-28">
          <h2 className="text-4xl font-bold md:text-6xl">الأرقام، بوضوح</h2>
          <p className="mt-4 max-w-[60ch] text-muted-foreground">{a.stats.note}</p>
          <div className="mt-10 space-y-8">
            {a.stats.platforms.map((p, pi) => (
              <div
                key={p.name}
                className={`rounded-[2rem] p-6 md:p-10 ${pi === 0 ? "surface-dark" : ""}`}
                style={{ backgroundColor: pi === 0 ? "#10182f" : "#19474c", color: "#f2ede2" }}
              >
                <h3 dir="ltr" className="text-end text-4xl font-bold" style={{ color: "#c9ab7e" }}>{p.name}</h3>
                <div className="mt-6 space-y-8">
                  {p.posts.map((post) => (
                    <div key={post.title}>
                      <p className="font-semibold">
                        {post.title}
                        {post.date && <span className="ms-2 text-sm opacity-60">({post.date})</span>}
                      </p>
                      <div className="mt-3 grid gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-2 lg:grid-cols-3">
                        {post.metrics.map((m) => (
                          <div key={m.kind} className="bg-black/20 p-5">
                            <div className="text-5xl font-bold md:text-6xl" style={{ color: "#f2ede2" }}>
                              <CountUp value={m.value} />
                            </div>
                            <p className="mt-2 font-medium">{m.label}</p>
                            <p dir="ltr" className="text-end text-xs opacity-60">{m.kind}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <details className="mt-6 rounded-2xl border border-border p-5">
            <summary className="cursor-pointer font-semibold">ما الفرق بين المقاييس؟</summary>
            <dl className="mt-4 space-y-3 text-sm text-muted-foreground">
              {a.stats.definitions.map(([k, v]) => (
                <div key={k}><dt className="inline font-semibold text-foreground">{k}: </dt><dd className="inline">{v}</dd></div>
              ))}
            </dl>
          </details>
        </section>
      )}

      {/* المشاركة */}
      {a.participation && (
        <section className="container-q mt-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <h2 className="text-4xl font-bold md:text-6xl">{a.participation.title}</h2>
              <p className="mt-6 max-w-[52ch] leading-loose text-muted-foreground">{a.participation.text}</p>
              <p className="mt-8 text-2xl font-bold leading-snug text-accent-strong md:text-3xl">
                <WordsReveal text={a.participation.quote} />
              </p>
            </div>
            {a.participation.photos.some((m) => !!m.src) && (
              <div className="grid grid-cols-2 gap-4">
                {a.participation.photos.filter((m) => !!m.src).map((m, i) => (
                  <div key={i} className={i === 0 ? "col-span-2" : ""}>
                    <MediaSlot media={m} className={i === 0 ? "aspect-video" : "aspect-square"} onOpen={() => setZoom(m)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* الفرصة الحقيقية */}
      {a.story && (
        <section className="mt-28 bg-ink py-24 text-ink-foreground md:py-36" aria-label="فرصة حقيقية">
          <div className="container-q grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div>
              <p className="max-w-[20ch] text-2xl font-semibold leading-snug text-ink-muted md:text-4xl">
                <WordsReveal text={a.story.lead} />
              </p>
              <p className="mt-14 text-sm font-semibold" style={{ color: "#c9ab7e" }}>{a.story.eyebrow}</p>
              <h2 className="mt-2 text-[clamp(3.6rem,13vw,10rem)] font-bold leading-none" style={{ color: "#c9ab7e" }}>
                {a.story.name}
              </h2>
              <p className="mt-8 max-w-[46ch] text-lg leading-loose">{a.story.text}</p>
            </div>
            {a.story.photo.src && <div className="mx-auto w-full max-w-sm" style={{ color: "#c9ab7e" }}>
              <MediaSlot media={a.story.photo} className="aspect-[4/5]" onOpen={() => setZoom(a.story!.photo)} />
            </div>}
          </div>
        </section>
      )}

      {/* الأرشيف */}
      {a.gallery && (
        <section className="container-q mt-24">
          <h2 className="text-4xl font-bold md:text-6xl">أرشيف الحملة</h2>
          <p className="mt-3 text-muted-foreground">اضغط على أي عنصر لعرضه بحجم كامل.</p>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {a.gallery.map((g) => {
              const m = g.media;
              const open = () => {
                if (g.type === "stats") document.getElementById("stats")?.scrollIntoView({ behavior: "smooth" });
                else if (m?.src) setZoom(m);
              };
              const pending = g.type === "pending" || (g.type !== "stats" && !m?.src);
              return (
                <button
                  key={g.title}
                  type="button"
                  onClick={open}
                  disabled={pending}
                  className={`group overflow-hidden rounded-2xl text-start ${pending ? "cursor-default border-2 border-dashed border-border" : "bg-primary text-primary-foreground"}`}
                  style={pending ? undefined : { backgroundColor: "#19474c", color: "#f2ede2" }}
                >
                  <div className="grid aspect-[4/5] place-items-center overflow-hidden">
                    {g.type === "stats" ? (
                      <span className="text-5xl" aria-hidden="true">▦</span>
                    ) : pending ? (
                      <span className="p-3 text-center text-sm text-muted-foreground">بانتظار الملف الأصلي</span>
                    ) : (
                      <img
                        src={g.type === "video" ? m?.poster : m?.src}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <span className="block p-3 text-sm">{g.type === "video" && "▶ "}{g.title}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      <Lightbox media={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
