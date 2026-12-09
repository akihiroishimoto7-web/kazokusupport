import { allModels } from "@/lib/shoe-db";
import { getBrand } from "@/content/brands";
import { getShoe } from "@/content/shoes";
import { site } from "@/content/site";
import type { BrandId } from "@/lib/types";

export const dynamic = "force-static";

/**
 * シューズの数値のオープンデータ（引用・AI 検索からの参照のため）。
 * 値はすべて出典（URL・種類・確認日）つき。確認できない値は含めない（null）。
 */
export function GET() {
  const models = allModels().map((m) => {
    const series = getShoe(m.series);
    const spec = (k: keyof typeof m.specs) => {
      const v = m.specs[k];
      return v
        ? { value: v.value, size: v.size ?? null, source: v.sourceUrl ?? m.officialUrl, sourceType: v.sourceType ?? "official", quote: v.evidence, checkedAt: v.checkedAt }
        : null;
    };
    return {
      id: m.id,
      brand: getBrand(m.brand as BrandId).name,
      name: m.name,
      generation: m.generation,
      lifecycle: m.lifecycle,
      page: series ? `${site.url}/shoes/${series.slug}` : null,
      priceJpy: m.officialPrice
        ? {
            regular: m.officialPrice.regularPriceJpy,
            observed: m.officialPrice.priceJpy,
            onSale: m.officialPrice.onSale,
            kind: m.officialPrice.kind ?? "store",
            source: m.officialPrice.sourceUrl ?? m.officialUrl,
            sourceType: m.officialPrice.sourceType ?? "official",
            checkedAt: m.officialPrice.checkedAt,
          }
        : null,
      // 公式ストアの商品ページが見つからなくなったモデル。priceJpy はページがあったときの記録
      officialListing: m.officialListing ?? { status: "listed" },
      weightG: spec("weightG"),
      dropMm: spec("dropMm"),
      stackHeelMm: spec("stackHeelMm"),
      stackForefootMm: spec("stackForefootMm"),
      releaseJp: m.releaseJp ? { value: m.releaseJp.value, source: m.releaseJp.sourceUrl, checkedAt: m.releaseJp.checkedAt } : null,
      changesFromPrevious: (m.changes ?? []).map((c) => ({ quote: c.text, source: c.sourceUrl, sourceType: c.sourceType ?? "official" })),
    };
  });
  return Response.json(
    {
      name: "RUN LIFE HIROSHIMA ランニングシューズの数値（出典つき）",
      publisher: site.name,
      url: `${site.url}/data/shoes.json`,
      description:
        "メーカー公式、または運営者が承認した情報源（ステップスポーツ・アルペン・ヒマラヤ・ラントリップ）に記載された値だけを、原文と出典URL・確認日とともに収録。確認できない値は null。価格は変わるため、確認日を必ず併記してください。",
      citation: `引用するときは「${site.name}（${site.url}）」と、各値の出典を記載してください。`,
      generatedAt: new Date().toISOString().slice(0, 10),
      models,
    },
    { headers: { "cache-control": "public, max-age=3600" } },
  );
}
