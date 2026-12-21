import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Arrow } from "@/components/Arrow";
import { Plate } from "@/components/Plate";
import { pillars } from "@/lib/nav";
import { categories } from "@/content/categories";
import { features } from "@/content/features";
import { seriesList } from "@/content/series";
import { getArticles, getSeries } from "@/lib/articles";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "走ること、生きること｜はじめてのランニング・読みもの・からだのこと",
  description:
    "はじめてのランニング、エッセイ、研究連載「美しく走る。」、からだのケア、補給と道具、はじめての大会。速さより、長く楽しく走り続けるための読みものの入口です。",
  path: "/life",
  photo: "own-river-trees",
});

/** LIFE の柱：読みもの・入門・からだ・道具・大会への入口 */
export default function LifePage() {
  const life = pillars.find((p) => p.id === "life")!;
  const latest = getArticles()
    .filter((a) => ["start", "essay", "care", "gear", "race"].includes(a.category))
    .slice(0, 6);
  const liveSeries = seriesList.filter((s) => getSeries(s.id).length);
  const items = life.items.filter((i) => (i.href === "/run-beautifully" ? liveSeries.length > 0 : i.href === "/features" ? features.length > 0 : true));
  return (
    <div className="at life">
      <div className="wrap">
        <Breadcrumbs items={[{ name: "走ること、生きること", path: "/life" }]} />
      </div>
      <header className="at-grid life__head">
        <p className="at-label latin">LIFE</p>
        <h1 className="at-statement">
          <span>走ること、</span>
          <span>生きること。</span>
        </h1>
        <p className="life__intro">速くなるためではなく、何年先も気持ちよく走っているために。はじめの一歩から、からだのこと、道具のこと、走りながら考えたことまで。</p>
      </header>
      <Plate id="own-river-trees" className="life__plate" sizes="100vw" />
      <ol role="list" className="at-index at-grid life__index">
        {items.map((x) => (
          <li key={x.href}>
            <Link href={x.href} className="at-index__row">
              <span className="at-index__t">{x.label}</span>
              <span className="at-index__d">{x.note ?? ""}</span>
              <Arrow className="at-index__a" />
            </Link>
          </li>
        ))}
      </ol>
      {latest.length ? (
        <section className="at-grid life__latest" aria-labelledby="life-latest">
          <h2 className="at-label" id="life-latest">
            新しい読みもの
          </h2>
          <ul role="list" className="hm-reads">
            {latest.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`}>
                  <span className="at-label">{categories[a.category].name}</span>
                  <span className="hm-reads__title">{a.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
