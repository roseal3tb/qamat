import type { Achievement } from "@/data/impactData";
import type { ComponentType } from "react";
import { CampaignCase } from "./CampaignCase";
import { GenericCase } from "./GenericCase";

/** سجل القوالب: أضف هنا قالبًا جديدًا لكل نوع إنجاز (story, product, partnership...) */
const caseLayouts: Partial<Record<Achievement["layout"], ComponentType<{ a: Achievement }>>> = {
  campaign: CampaignCase,
};

export function CaseView({ a }: { a: Achievement }) {
  const Layout = caseLayouts[a.layout] ?? GenericCase;
  return <Layout a={a} />;
}
