import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NextShoeFinder } from "@/components/NextShoeFinder";
import { brands } from "@/content/brands";
import { publicShoes } from "@/content/shoes";
import { allModels } from "@/lib/shoe-db";
import { allProfiles } from "@/lib/shoe-profile";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "次の一足を、今の一足から｜いま履いているシューズから、次の候補を探す",
  description:
    "いま履いているランニングシューズを選び、「もう少し柔らかく」「軽く」「安く」などの希望を選ぶと、候補を最大5足。違い・変わらないところ・注意点・価格差と重量差を、出典つきのデータで示します。",
  path: "/shoes/next",
});

export default function NextShoePage() {
  const profiles = allProfiles(publicShoes(), allModels());
  return (
    <div className="wrap cp-page">
      <Breadcrumbs
        items={[
          { name: "ランニングシューズ研究所", path: "/shoes" },
          { name: "次の一足を、今の一足から", path: "/shoes/next" },
        ]}
      />
      <header className="cp-page__head">
        <p className="cp-page__kicker">次の一足を、今の一足から。</p>
        <h1 className="cp-page__title">いま履いているシューズから、次の候補を探す</h1>
      </header>
      <NextShoeFinder profiles={profiles} brands={Object.fromEntries(brands.map((b) => [b.id, b.name]))} />
    </div>
  );
}
