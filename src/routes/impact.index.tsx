import { Footer } from "@/components/qamat/Footer";
import { Navbar } from "@/components/qamat/Navbar";
import { ImpactIndex } from "@/components/impact/ImpactIndex";
import { createFileRoute } from "@tanstack/react-router";

const title = "إنجازات قامات | OUR IMPACT — QAMAT";
const description = "الأثر لا يُروى فقط، بل يُوثّق. حملات ومبادرات وشراكات وإنجازات أعضاء قامات.";

export const Route = createFileRoute("/impact/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 md:pt-28">
        <ImpactIndex />
      </main>
      <Footer />
    </div>
  ),
});
