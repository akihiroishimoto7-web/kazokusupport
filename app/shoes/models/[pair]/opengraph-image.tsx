import { getBrand } from "@/content/brands";
import { allModels } from "@/lib/shoe-db";
import { curatedPairs, generationPairs, modelPairSlug } from "@/lib/model-pairs";
import { OG_SIZE, pairImage } from "@/lib/og";
import type { BrandId } from "@/lib/types";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "2足のランニングシューズの比較";

export const generateStaticParams = () => [
  ...generationPairs(allModels()).map(({ older, newer }) => ({ pair: modelPairSlug(newer, older) })),
  ...curatedPairs(allModels()).map((c) => ({ pair: c.slug })),
];

export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const x = curatedPairs(allModels()).find((c) => c.slug === pair);
  if (x) return pairImage({ a: `${getBrand(x.a.brand as BrandId).name} ${x.a.name}`, b: `${getBrand(x.b.brand as BrandId).name} ${x.b.name}`, kicker: "COMPARE" });
  const g = generationPairs(allModels()).find(({ older, newer }) => modelPairSlug(newer, older) === pair);
  const brand = g ? getBrand(g.newer.brand as BrandId).name : "";
  return pairImage({ a: g ? `${brand} ${g.older.name}` : "RUN LIFE HIROSHIMA", b: g ? `${brand} ${g.newer.name}` : "", kicker: "GENERATIONS" });
}
