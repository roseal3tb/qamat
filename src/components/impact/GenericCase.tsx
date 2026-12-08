import { categoryLabel, type Achievement } from "@/data/impactData";
import { Link } from "@tanstack/react-router";

/** قالب احتياطي لأي إنجاز لم يُصمَّم له قالب خاص بعد */
export function GenericCase({ a }: { a: Achievement }) {
  return (
    <div className="container-q">
      <Link to="/impact" className="label-q">← كل الإنجازات</Link>
      <h1 className="mt-6 text-5xl font-bold md:text-8xl">{a.title}</h1>
      <p className="mt-2 text-2xl text-accent-strong md:text-4xl">{a.subtitle}</p>
      <p className="mt-6 text-sm font-semibold text-accent-strong">{categoryLabel(a.category)} · {a.department}</p>
      <p className="mt-8 max-w-[60ch] leading-loose text-muted-foreground">{a.description}</p>
    </div>
  );
}
