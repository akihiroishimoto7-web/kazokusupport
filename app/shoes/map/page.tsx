import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShoeMap } from "@/components/ShoeMap";
import { brands, shoePurposes } from "@/content/brands";
import { publicShoes } from "@/content/shoes";
import { allModels } from "@/lib/shoe-db";
import { allProfiles } from "@/lib/shoe-profile";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "ランニングシューズのポジショニングマップ｜重さ・価格・厚さ・ドロップで見る",
  description:
    "主要メーカーのランニングシューズを、公式に確認できた重量・価格・かかとの厚さ・ドロップで並べた地図。根拠のない点数は使わず、メーカー・価格帯・用途で絞り込めます。",
  path: "/shoes/map",
});

export default function ShoeMapPage() {
  const profiles = allProfiles(publicShoes(), allModels());
  const used = new Set(profiles.map((p) => p.brand));
  return (
    <div className="wrap cp-page">
      <Breadcrumbs
        items={[
          { name: "ランニングシューズ研究所", path: "/shoes" },
          { name: "ポジショニングマップ", path: "/shoes/map" },
        ]}
      />
      <header className="cp-page__head">
        <p className="cp-page__kicker">数字で、並べてみる。</p>
        <h1 className="cp-page__title">ランニングシューズのポジショニングマップ</h1>
        <p className="smap__lead">
          重さと価格、かかとの厚さとドロップ。確かめられた数字だけで並べると、似ているシューズと、離れているシューズが見えてきます。履き心地は数字だけでは決まらないので、気になったら
          <Link href="/shoes/next">今の一足からくらべる</Link>
          ところへ進んでください。
        </p>
      </header>
      <ShoeMap
        profiles={profiles}
        brands={Object.fromEntries(brands.filter((b) => used.has(b.id)).map((b) => [b.id, b.name]))}
        purposes={shoePurposes.map((p) => ({ id: p.id, title: p.title }))}
      />
    </div>
  );
}
