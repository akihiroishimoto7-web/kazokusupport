import { Suspense } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShoeFinder } from "@/components/tools/ShoeFinder";
import { publicShoes } from "@/content/shoes";
import { brands } from "@/content/brands";
import { buildMetadata } from "@/lib/seo";
import { getAmebloEntries } from "@/lib/ameblo";
import { linkEntries } from "@/lib/ameblo-match";
import { amebloUrl, social } from "@/content/social";
import { allModels, priceIndex } from "@/lib/shoe-db";
import { generationPairs, modelPairSlug } from "@/lib/model-pairs";

export const metadata = buildMetadata({
  title: "ランニングシューズ診断",
  description: "6つの質問に答えるだけで、あなたに合うランニングシューズのタイプと、その理由、候補のシリーズがわかります。",
  path: "/tools/shoe-finder",
});

// アメブロの新着を反映するため、1時間ごとにつくり直します
export const revalidate = 3600;

export default async function ShoeFinderPage() {
  const linked = linkEntries(await getAmebloEntries()).filter((e) => e.shoes.length || e.purposes.length);
  const shoes = publicShoes();
  const brandNames = Object.fromEntries(brands.map((b) => [b.id, b.name]));
  const generationLinks = Object.fromEntries(
    generationPairs(allModels()).map(({ older, newer }) => [
      newer.series,
      { path: `/shoes/models/${modelPairSlug(newer, older)}`, label: `${older.name}と${newer.name}の違い` },
    ]),
  );
  return (
    <div className="tool-page">
      <div className="wrap">
        <Breadcrumbs
          items={[
            { name: "診断とツール", path: "/tools" },
            { name: "ランニングシューズ診断", path: "/tools/shoe-finder" },
          ]}
        />
      </div>
      <Suspense
        fallback={
          <div className="wrap finder finder--loading">
            <h1 className="hub__title">ランニングシューズ診断</h1>
            <p>読み込んでいます…</p>
          </div>
        }
      >
        <ShoeFinder shoes={shoes} prices={priceIndex()} generationLinks={generationLinks} brandNames={brandNames} ameblo={{ entries: linked, blogUrl: amebloUrl(), title: social.ameblo.title }} />
      </Suspense>
    </div>
  );
}
