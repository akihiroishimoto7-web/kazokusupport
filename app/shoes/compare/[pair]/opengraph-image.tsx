import { getBrand } from "@/content/brands";
import { getShoe, publicShoes } from "@/content/shoes";
import { isIndexableShoe } from "@/lib/shoe-db";
import { comparablePairs, pairSlug, parsePairSlug } from "@/lib/shoe-pairs";
import { OG_SIZE, pairImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "2足のランニングシューズの比較";

export const generateStaticParams = () => comparablePairs(publicShoes(), isIndexableShoe).map(([a, b]) => ({ pair: pairSlug(a.slug, b.slug) }));

export default async function Image({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const p = parsePairSlug(pair);
  const a = p ? getShoe(p[0]) : null;
  const b = p ? getShoe(p[1]) : null;
  const name = (s: NonNullable<typeof a>) => `${getBrand(s.brand).name} ${s.model ?? s.series}`;
  return pairImage({ a: a ? name(a) : "RUN LIFE HIROSHIMA", b: b ? name(b) : "", kicker: "COMPARE" });
}
