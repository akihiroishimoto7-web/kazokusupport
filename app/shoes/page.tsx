import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Arrow } from "@/components/Arrow";
import { ArticleIndex } from "@/components/ArticleList";
import { ShoeList } from "@/components/ShoeList";
import { categories } from "@/content/categories";
import { brands, shoePurposes } from "@/content/brands";
import { getShoe, modelsInResearch, publicShoes } from "@/content/shoes";
import { formatYen } from "@/lib/format";
import { sales } from "@/content/sales";
import { activeSales } from "@/lib/sales";
import { labPromises } from "@/content/lab";
import { AmebloList } from "@/components/SocialSections";
import { getAmebloEntries } from "@/lib/ameblo";
import { isRecommendableDeal, linkEntries } from "@/lib/ameblo-match";
import { social, amebloUrl } from "@/content/social";
import { getArticlesByCategory } from "@/lib/articles";
import { formatDate } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";

const cat = categories.shoes;
export const metadata = buildMetadata({ title: cat.name, description: cat.intro, path: cat.path });

export const revalidate = 3600;

const LAB_TOOLS = [
  { href: "/shoes/next", q: "いまの靴は気に入っている。でも、もう少し何かがほしい", name: "次の一足を、今の一足から" },
  { href: "/shoes/models", q: "新しいモデルが出た。買い替える価値はある？", name: "新旧モデルの比較" },
  { href: "/shoes/map", q: "重さ・価格・厚さで、全体を見わたしたい", name: "ポジショニングマップ" },
  { href: "/tools/rotation", q: "何足あればいい？ いまの靴で足りている？", name: "履き分け診断" },
];

const LAB_FAQ = [
  { q: "はじめての一足は、何を基準に選べばいい？", a: "値段や流行より、足に合うかどうか。走る目的と距離から、合うタイプを先に知ると迷いにくくなります。", href: "/tools/shoe-finder", link: "シューズ診断へ" },
  { q: "最新モデルと前のモデル、どちらを買うべき？", a: "前のモデルに不満がなく、値下がりしているなら、それで十分なことも多いはずです。", href: "/shoes/models", link: "新旧モデルの比較へ" },
  { q: "ドロップやスタックハイトとは？", a: "かかとと前足部の厚さの差と、底の厚さのこと。数字の意味を知ると、比較がしやすくなります。", href: "/articles/shoes-glossary", link: "シューズの言葉へ" },
  { q: "シューズは何足あればいい？", a: "一足でも走れます。練習の種類や距離が増えたときに、役割の違う靴を考えれば十分です。", href: "/tools/rotation", link: "履き分け診断へ" },
];

export default async function ShoesPage() {
  const rawEntries = await getAmebloEntries(social.ameblo.limit + 10);
  const okUrls = new Set(linkEntries(rawEntries).filter(isRecommendableDeal).map((e) => e.url));
  const amebloEntries = rawEntries.filter((e) => okUrls.has(e.url)).slice(0, social.ameblo.limit);
  const all = publicShoes();
  const reviews = all.filter((s) => s.status === "review");
  const articles = getArticlesByCategory("shoes");
  const today = new Date().toISOString().slice(0, 10);
  const activeSaleList = activeSales(sales, (slug) => getShoe(slug)?.brand ?? "", today);

  return (
    <div className="hub shoes-hub">
      <div className="wrap">
        <Breadcrumbs items={[{ name: cat.name, path: cat.path }]} />
      </div>
      <header className="hub__head wrap">
        <div className="hub__title-block">
          <p className="hub__catch">{cat.catch}</p>
          <h1 className="hub__title">
            <span className="wb">ランニングシューズ</span>
            <span className="wb">研究所</span>
          </h1>
          <p className="hub__intro">{cat.intro}</p>
        </div>
      </header>

      <section className="wrap hub__section">
        <div className="finder-invite finder-invite--wide">
          <div>
            <p className="finder-invite__title">迷ったら、ここから。</p>
            <p className="finder-invite__text">6つの質問に答えるだけ。合うシューズのタイプと、その理由、候補のシリーズを表示します。</p>
          </div>
          <div className="finder-invite__actions">
            <Link href="/tools/shoe-finder" className="button button--primary">
              ランニングシューズ診断 <Arrow />
            </Link>
            <Link href="/shoes/compare" className="button button--light">
              3足まで並べてくらべる <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <section className="wrap hub__section" aria-labelledby="lab-tools">
        <h2 className="hub__h2" id="lab-tools">
          研究所の道具
        </h2>
        <ul role="list" className="lab-tools">
          {LAB_TOOLS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="lab-tools__item">
                <span className="lab-tools__q">{t.q}</span>
                <span className="lab-tools__name">
                  {t.name} <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap hub__section" aria-labelledby="promise">
        <h2 className="hub__h2" id="promise">
          研究所の約束
        </h2>
        <ul role="list" className="promises-inline">
          {labPromises.map((p) => (
            <li key={p.title}>
              <p className="promises__title">{p.title}</p>
              <p className="promises__text">{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {amebloEntries.length ? (
        <section className="wrap hub__section" aria-label="アメブロの新しい記事">
          <AmebloList entries={amebloEntries} blogUrl={amebloUrl()} blogTitle={social.ameblo.title} heading="レビューと比較の新しい記事" placement="shoes-hub" />
        </section>
      ) : null}

      {/* 定価の一覧（以前はトップページにあったもの。研究所に集約） */}
      <section className="wrap hub__section" aria-labelledby="prices">
        <h2 className="hub__h2" id="prices">
          数値を確認したモデルの定価
        </h2>
        <table className="at-ledger hub-ledger">
          <caption className="sr-only">数値を確認したモデルと、税込の定価</caption>
          <tbody>
            {modelsInResearch
              .filter((m) => m.status === "confirmed")
              .map((m) => {
                const s = getShoe(m.shoe);
                return (
                  <tr key={m.name}>
                    <th scope="row">
                      <Link href={`/shoes/${m.shoe}`} className="latin">
                        {m.name}
                      </Link>
                    </th>
                    <td className="num">{s?.specs.priceJpy.value ? formatYen(s.specs.priceJpy.value) : "—"}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
        <p className="hub__note">価格は税込の定価。確認日と出典は、各シューズのページに載せています。</p>
      </section>

      <section className="wrap hub__section" aria-labelledby="research">
        <h2 className="hub__h2" id="research">
          いま調べているモデル
        </h2>
        <p className="hub__note">
          メーカー公式サイトの仕様を確認できたものから掲載しています。運営者が実際に履いたものは、レビューとして別に書きます。
        </p>
        <ul role="list" className="reads research-list">
          {modelsInResearch.map((m) => (
            <li key={m.name}>
              <Link href={`/shoes/${m.shoe}`} className="read">
                <span className="read__title latin">{m.name}</span>
                <span className={m.status === "confirmed" ? "research-list__ok" : "research-list__wait"}>{m.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap hub__section" aria-labelledby="by-worry">
        <h2 className="hub__h2" id="by-worry">
          悩みや用途から探す
        </h2>
        <ul role="list" className="purpose-grid">
          {shoePurposes.map((p) => (
            <li key={p.id}>
              <Link href={`/shoes/purpose/${p.id}`} className="purpose-item">
                <span className="purpose-item__q">{p.question}</span>
                <span className="purpose-item__t">
                  {p.title} <Arrow />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {articles.length ? (
        <section className="wrap hub__section" aria-labelledby="basics">
          <h2 className="hub__h2" id="basics">
            選ぶ前に読む
          </h2>
          <ArticleIndex articles={articles} showCategory={false} />
        </section>
      ) : null}

      <section className="wrap hub__section" aria-labelledby="by-brand">
        <h2 className="hub__h2" id="by-brand">
          メーカーから探す
        </h2>
        <ul role="list" className="brand-list">
          {brands.map((b) => {
            const n = all.filter((s) => s.brand === b.id).length;
            return (
              <li key={b.id}>
                <Link href={`/shoes/brand/${b.id}`} className="brand-item">
                  <span className="brand-item__name latin">{b.name}</span>
                  <span className="brand-item__ja">{b.nameJa}</span>
                  <span className="brand-item__n num">{n}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {activeSaleList.length ? (
        <section className="wrap hub__section" aria-labelledby="sales">
          <h2 className="hub__h2" id="sales">
            確認できているセール
          </h2>
          <ul role="list" className="index-list">
            {activeSaleList.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="index-item">
                  <span className="index-item__body">
                    <span className="index-item__title">
                      {s.shop}「{s.title}」
                    </span>
                    <span className="index-item__desc">
                      {formatDate(s.endsAt)}まで。{s.note}（{formatDate(s.checkedAt)}確認）
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="wrap hub__section" aria-labelledby="faq">
        <h2 className="hub__h2" id="faq">
          よくある疑問
        </h2>
        <dl className="lab-faq">
          {LAB_FAQ.map((f) => (
            <div key={f.q}>
              <dt>{f.q}</dt>
              <dd>
                {f.a}
                <Link href={f.href}>{f.link}</Link>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap hub__section" aria-labelledby="all">
        <h2 className="hub__h2" id="all">
          登録しているシューズ
        </h2>
        <p className="hub__note">
          {reviews.length
            ? `レビュー公開中 ${reviews.length}足。`
            : "現在は、各メーカーの主要シリーズの位置づけをまとめた「シリーズ概要」のみを掲載しています。"}
          価格・重量・厚さなどのスペックは、メーカー公式で確認できたものから順に掲載します。実際に履いたものは、レビューとして公開します。
        </p>
        <ShoeList shoes={all} />
      </section>
    </div>
  );
}
