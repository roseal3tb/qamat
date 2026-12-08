import { CaseView } from "@/components/impact/CaseView";
import { Footer } from "@/components/qamat/Footer";
import { Navbar } from "@/components/qamat/Navbar";
import { findAchievement } from "@/data/impactData";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/impact/$id")({
  head: ({ params }) => {
    const a = findAchievement(params.id);
    const title = a ? `${a.title}: ${a.subtitle} | إنجازات قامات` : "إنجازات قامات";
    return {
      meta: [
        { title },
        { name: "description", content: a?.description ?? "" },
        { property: "og:title", content: title },
        { property: "og:description", content: a?.description ?? "" },
        { property: "og:type", content: "article" },
        ...(a?.cover[0] ? [{ property: "og:image", content: a.cover[0] }] : []),
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ImpactCaseRoute,
});

function ImpactCaseRoute() {
  const { id } = Route.useParams();
  const a = findAchievement(id);
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 md:pt-28">
        {a ? (
          <CaseView a={a} />
        ) : (
          <div className="container-q py-24 text-center">
            <p className="text-2xl font-bold">لم نجد هذا الإنجاز</p>
            <Link to="/impact" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-primary-foreground">
              العودة إلى الإنجازات
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
