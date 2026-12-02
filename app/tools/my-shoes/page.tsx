import { Suspense } from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { MyShoes, type CatalogItem } from "@/components/tools/MyShoes";
import { publicShoes } from "@/content/shoes";
import { getBrand } from "@/content/brands";
import { amebloUrl, social } from "@/content/social";
import { priceIndex } from "@/lib/shoe-db";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "マイシューズ｜履いている靴の距離と、見直しの目安",
  description:
    "持っているランニングシューズを登録して、走った距離、用途のかたより、見直しの目安を一か所に。買い替えを急かさず、まだ履ける靴はまだ履ける、と伝えます。記録はこの端末にだけ保存されます。",
  path: "/tools/my-shoes",
});

export default function MyShoesPage() {
  const prices = priceIndex();
  const catalog: CatalogItem[] = publicShoes()
    .map((s) => {
      const brand = getBrand(s.brand).name;
      const opts = prices[s.slug] ?? [];
      const cheapest = opts.length ? [...opts].sort((a, b) => a.priceJpy - b.priceJpy)[0]! : null;
      return { slug: s.slug, brand, label: `${brand} ${s.model ?? s.series}`, purposes: s.purposes, deal: cheapest };
    })
    .sort((a, b) => a.brand.localeCompare(b.brand) || a.label.localeCompare(b.label));
  return (
    <div className="tool-page">
      <div className="wrap">
        <Breadcrumbs items={[{ name: "診断とツール", path: "/tools" }, { name: "マイシューズ", path: "/tools/my-shoes" }]} />
      </div>
      <div className="wrap tool-page__inner">
        <header className="tool-page__head">
          <p className="hub__catch">靴にも、走った時間が残る。</p>
          <h1 className="hub__title">マイシューズ</h1>
          <p className="hub__intro">
            いま履いている靴を登録すると、走った距離と、用途のかたより、あなたが決めた見直しの目安が一か所にまとまります。買い替えを急かすためのものではありません。まだ履ける靴は、まだ履けます。
          </p>
        </header>
        <Suspense fallback={<p className="muted">読み込んでいます…</p>}>
          <MyShoes catalog={catalog} amebloUrl={amebloUrl()} amebloTitle={social.ameblo.title} />
        </Suspense>
        <p className="tool-page__foot">
          <Link href="/tools/log" className="text-link">
            ランニング記録ノート
          </Link>
          ・
          <Link href="/shoes" className="text-link">
            ランニングシューズ研究所
          </Link>
        </p>
      </div>
    </div>
  );
}
