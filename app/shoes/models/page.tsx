import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Arrow } from "@/components/Arrow";
import { getBrand } from "@/content/brands";
import { getShoe } from "@/content/shoes";
import { allModels, discountRate, isOffStore } from "@/lib/shoe-db";
import type { ShoeModel } from "@/lib/shoe-db-types";
import { generationPairs, modelPairSlug } from "@/lib/model-pairs";
import { parseWeight, sameScale } from "@/lib/shoe-profile";
import { formatDate, formatYen } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = buildMetadata({
  title: "最新モデルに買い替える価値はあるか？｜ランニングシューズの新旧比較",
  description:
    "ペガサス、カヤノ、クリフトンなど、同じシリーズの現行モデルと一つ前のモデルを、定価・重量・ドロップ・厚さ・公式の変更点でくらべます。型落ちで十分な人も、はっきり書きます。",
  path: "/shoes/models",
});

const weightOf = (m: ShoeModel) => (m.specs.weightG ? parseWeight(m.specs.weightG.value, m.specs.weightG.size) : null);
const mm = (v?: { value: number }) => (v ? `${v.value}mm` : "未確認");

/** 確認できた数値だけで、前作・新作それぞれの良さを短く言う（推測しない） */
function merits(older: ShoeModel, newer: ShoeModel) {
  const o: string[] = [];
  const n: string[] = [];
  const p0 = older.officialPrice?.regularPriceJpy ?? null;
  const p1 = newer.officialPrice?.regularPriceJpy ?? null;
  if (p0 && p1 && p1 > p0) o.push(`定価が${formatYen(p1 - p0)}安い`);
  const off = discountRate(older);
  if (off && !isOffStore(older)) o.push(`公式ストアで${off}%引き（${formatDate(older.officialPrice!.checkedAt)}確認）`);
  const w0 = weightOf(older);
  const w1 = weightOf(newer);
  if (w0 && w1 && sameScale(w0, w1)) {
    if (w1.g < w0.g) n.push(`${w0.g - w1.g}g軽い（同じ計測サイズ）`);
    if (w0.g < w1.g) o.push(`${w1.g - w0.g}g軽い（同じ計測サイズ）`);
  }
  if (newer.changes?.length) n.push("メーカーが説明する改良点がある（下の原文）");
  if (!o.length) o.push("履き心地が分かっているなら、同じ感覚で走り続けられる");
  if (isOffStore(older)) o.push("ただし公式ストアには掲載がなく、在庫は販売店しだい");
  return { o, n };
}

export default function ModelsHub() {
  const models = allModels();
  const pairs = generationPairs(models);
  const paired = new Set(pairs.map((p) => p.newer.series));
  const waiting = models
    .filter((m) => m.lifecycle === "current" && !paired.has(m.series))
    .map((m) => ({ m, shoe: getShoe(m.series) }))
    .filter((x) => x.shoe && x.shoe.status !== "draft");

  return (
    <div className="wrap gen-hub">
      <Breadcrumbs
        items={[
          { name: "ランニングシューズ研究所", path: "/shoes" },
          { name: "新旧モデルの比較", path: "/shoes/models" },
        ]}
      />
      <header className="cp-page__head">
        <p className="cp-page__kicker">新しいほど、良いとは限らない。</p>
        <h1 className="cp-page__title">最新モデルに買い替える価値はあるか？</h1>
        <p className="smap__lead">
          同じシリーズの現行モデルと一つ前のモデルを、公式に確認できた数字と、メーカー自身の説明でくらべます。いまの一足に不満がなく、前のモデルが安くなっているなら、それで十分なことも多いはずです。
        </p>
      </header>

      <ul role="list" className="gen-list">
        {pairs.map(({ older, newer }) => {
          const shoe = getShoe(newer.series)!;
          const brand = getBrand(shoe.brand);
          const w0 = weightOf(older);
          const w1 = weightOf(newer);
          const { o, n } = merits(older, newer);
          return (
            <li key={newer.id} className="gen-card">
              <p className="gen-card__brand latin">{brand.name}</p>
              <h2 className="gen-card__title latin">
                {older.name} → {newer.name}
              </h2>
              <div className="table-wrap" tabIndex={0}>
                <table className="compare gen-table">
                  <thead>
                    <tr>
                      <th scope="col">
                        <span className="sr-only">項目</span>
                      </th>
                      <th scope="col" className="latin">
                        {older.name}
                      </th>
                      <th scope="col" className="latin">
                        {newer.name}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">定価（税込）</th>
                      <td>{older.officialPrice?.regularPriceJpy ? formatYen(older.officialPrice.regularPriceJpy) : "未確認"}</td>
                      <td>{newer.officialPrice?.regularPriceJpy ? formatYen(newer.officialPrice.regularPriceJpy) : "未確認"}</td>
                    </tr>
                    <tr>
                      <th scope="row">重量</th>
                      <td>{w0 ? w0.label : "未確認"}</td>
                      <td>{w1 ? w1.label : "未確認"}</td>
                    </tr>
                    <tr>
                      <th scope="row">ドロップ</th>
                      <td>{mm(older.specs.dropMm)}</td>
                      <td>{mm(newer.specs.dropMm)}</td>
                    </tr>
                    <tr>
                      <th scope="row">かかと／前足部の厚さ</th>
                      <td>
                        {mm(older.specs.stackHeelMm)}／{mm(older.specs.stackForefootMm)}
                      </td>
                      <td>
                        {mm(newer.specs.stackHeelMm)}／{mm(newer.specs.stackForefootMm)}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">ミッドソール・アウトソール</th>
                      <td colSpan={2} className="muted">
                        素材名は、公式の仕様表で両方を確認できていません（未確認）。変更点の原文に書かれている場合があります。
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {newer.changes?.length ? (
                <div className="gen-card__changes">
                  <p className="gen-card__label">主な変更点（メーカーなどの記載の原文）</p>
                  <q>{newer.changes[0]!.text}</q>
                </div>
              ) : null}
              <div className="gen-card__merits">
                <div>
                  <p className="gen-card__label">前のモデルの良さ</p>
                  <ul>
                    {o.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="gen-card__label">新しいモデルの良さ</p>
                  <ul>
                    {(n.length ? n : ["数字の上では、大きな違いは確認できていません"]).map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="shoe__more">
                <Link href={`/shoes/models/${modelPairSlug(newer, older)}`}>
                  くわしくくらべる <Arrow />
                </Link>
              </p>
            </li>
          );
        })}
      </ul>

      {waiting.length ? (
        <section className="gen-waiting" aria-labelledby="waiting">
          <h2 id="waiting" className="hub__h2">
            前のモデルを調べている途中のシリーズ
          </h2>
          <p className="spec-help">
            一つ前のモデルの公式仕様を、出典つきで確認できしだい、ここに比較を加えます。確認できるまでは、推測で比べません。
          </p>
          <ul role="list" className="inline-links">
            {waiting.map(({ m, shoe }) => (
              <li key={m.id}>
                <Link href={`/shoes/${shoe!.slug}`} className="latin">
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
