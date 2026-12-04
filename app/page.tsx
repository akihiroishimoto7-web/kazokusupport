import Link from "next/link";
import { Plate } from "@/components/Plate";
import { Arrow } from "@/components/Arrow";
import { courses } from "@/content/courses";
import { shoePurposes } from "@/content/brands";
import { gearCategories, gearScenes } from "@/content/gear";
import { modelsInResearch, getShoe } from "@/content/shoes";
import { sales } from "@/content/sales";
import { categories } from "@/content/categories";
import { featuredEssay } from "@/content/home";
import { features } from "@/content/features";
import { getArticle, getArticles } from "@/lib/articles";
import { courseStats, ROUTE_KIND_LABEL } from "@/lib/course-stats";
import { formatDate, formatYen } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";
import { InstagramGallery, AmebloList } from "@/components/SocialSections";
import { getInstagramPosts } from "@/lib/instagram";
import { getAmebloEntries } from "@/lib/ameblo";
import { social, amebloUrl, instagramUrl } from "@/content/social";

export const metadata = buildMetadata({ path: "/" });

// Instagram・アメブロの新着を反映するため、1時間ごとにつくり直します
export const revalidate = 3600;

/**
 * トップページ：広島で走る、ある一日。
 * 写真の光（日なた → 夕暮れ → 夜）に合わせて、背景の色が生成りから墨へ移っていく。
 * 時刻は写真に記録がないため書かない。光のようすだけで章を分ける。
 * 設計の考え方は docs/design/system.md
 */
export default async function HomePage() {
  const [igPosts, amebloEntries] = await Promise.all([getInstagramPosts(), getAmebloEntries()]);
  const today = new Date().toISOString().slice(0, 10);
  const essay = getArticle(featuredEssay);
  const latest = getArticles().slice(0, 6);
  // 表紙の海から、最初に走り出す川（太田川河川敷）。後半の図鑑ではくり返さない
  const departure = courses.find((c) => c.slug === "otagawa-riverside" && c.route);
  const departureStats = departure ? courseStats(departure) : null;
  const routed = courses.filter((c) => (c.route || c.itinerary) && c !== departure);
  // 夜の章の大きな写真（原爆ドーム）と重ならないよう、別の写真のコースを大きく見せる
  const bigCourse = routed.find((c) => c.photo !== "own-dome-night") ?? routed[0];
  const restCourses = routed.filter((c) => c !== bigCourse);
  const activeSales = sales.filter((s) => s.endsAt >= today);
  const confirmed = modelsInResearch.filter((m) => m.status === "confirmed").slice(0, 8);
  const knee = getArticle("care-knee-pain");
  const firstWeek = getArticle("start-first-week");
  const habit = getArticle("start-make-it-habit");
  const columns = ["column-osako-style", "column-kipchoge-form"]
    .map((slug) => getArticle(slug))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const feature = features[0];

  return (
    <div className="at">
      {/* ============================================================ 表紙 */}
      <section className="at-cover" aria-labelledby="cover-title">
        <Plate id="own-seto-dusk" className="at-cover__plate" sizes="100vw" priority caption={false} />
        <div className="at-cover__veil" aria-hidden="true" />
        <h1 className="at-cover__title" id="cover-title">
          <span>ただ、</span>
          <span>走る。</span>
        </h1>
        <p className="at-cover__line">
          <span className="latin">The beauty of ordinary days.</span>
          <span>日常の中にある美しさ。</span>
        </p>
        <p className="at-cover__cap">瀬戸内の海と島影　写真：運営者撮影</p>
        <span className="at-cover__cue" aria-hidden="true" />
      </section>

      {/* ============================================================ 走り出す：海から川へ */}
      {departure ? (
        <section className="at-depart at-grid" aria-labelledby="depart-title">
          <p className="at-depart__line" data-reveal>
            <span>海へそそぐ川を、</span>
            <span>さかのぼって走る。</span>
          </p>
          <div className="at-depart__scene" data-reveal>
            <Plate id={departure.photo} className="at-depart__plate" sizes="(min-width: 900px) 66vw, 100vw" />
            <div className="at-depart__meta">
              <h2 className="at-depart__name" id="depart-title">
                {departure.name}
              </h2>
              {departureStats ? <p className="at-depart__nums num">{departureStats.distanceKm.toFixed(1)}km</p> : null}
              <Link href={`/courses/${departure.slug}`} className="at-link at-depart__link">
                この道を走る <Arrow />
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* ============================================================ 日なた：読む */}
      <section className="at-chapter at-tone-sun" aria-labelledby="ch-sun">
        <ChapterMark id="ch-sun" light="日なた" what="走るということ" />

        <article className="at-spread at-grid">
          <Plate id="own-river-sunlight" className="at-spread__plate" sizes="(min-width: 1024px) 62vw, 100vw" drift />
          <div className="at-spread__text">
            <p className="at-label">{essay ? categories[essay.category].name : "読みもの"}</p>
            <h2 className="at-h2">
              <Link href={essay ? `/articles/${essay.slug}` : "/essays"}>{essay?.title ?? "走ること、生きること"}</Link>
            </h2>
            {essay?.description ? <p className="at-lede">{essay.description}</p> : null}
            <Link href={essay ? `/articles/${essay.slug}` : "/essays"} className="at-link">
              読む <Arrow />
            </Link>
          </div>
        </article>

        <div className="at-duo at-grid">
          {[firstWeek, habit].filter(Boolean).map((a, i) => (
            <Link key={a!.slug} href={`/articles/${a!.slug}`} className={`at-story at-story--${i}`} data-reveal>
              {a!.hero ? <Plate id={a!.hero} className="at-story__plate" sizes="(min-width: 1024px) 34vw, 100vw" caption={false} /> : null}
              <span className="at-label">{categories[a!.category].name}</span>
              <span className="at-story__title">{a!.title}</span>
              <span className="at-story__lede">{a!.lede ?? a!.description}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ============================================================ 特集とコラム */}
      <section className="at-chapter at-tone-paper" aria-labelledby="ch-read">
        <ChapterMark id="ch-read" light="日なた" what="特集とコラム" />
        {feature ? (
          <Link href={feature.path} className="at-feature" data-reveal>
            <span className="at-feature__word latin" aria-hidden="true">
              {feature.title}
            </span>
            <span className="at-feature__meta at-grid">
              <span className="at-label">特集　第1弾</span>
              <span className="at-feature__title">
                <span className="sr-only">{feature.title}｜</span>
                {feature.subtitle}
              </span>
              <span className="at-feature__desc">{feature.description}</span>
              <span className="at-link">
                特集を読む <Arrow />
              </span>
            </span>
          </Link>
        ) : null}
        <div className="at-columns at-grid">
          {columns.map((c, i) => (
            <Link key={c.slug} href={`/articles/${c.slug}`} className={`at-col at-col--${i}`} data-reveal>
              {c.hero ? <Plate id={c.hero} className="at-col__plate" sizes="(min-width: 1024px) 30vw, 100vw" caption={false} /> : null}
              <span className="at-label">コラム</span>
              <span className="at-col__title">{c.title}</span>
              <span className="at-col__lede">{c.lede}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ============================================================ 選ぶ：シューズ */}
      <section className="at-chapter at-tone-white at-shoes" aria-labelledby="ch-shoes">
        <ChapterMark id="ch-shoes" light="日なた" what="ランニングシューズ" />
        <div className="at-grid">
          <h2 className="at-statement" data-reveal>
            <span>高い一足より、</span>
            <span>合う一足。</span>
          </h2>
          <p className="at-shoes__intro">
            速さのためではなく、痛くならないこと、また履きたくなること。メーカー公式と、信頼できる販売店の記載だけで、数値を確かめています。
          </p>
        </div>

        <ol className="at-index at-grid" role="list">
          {[
            { href: "/tools/shoe-finder", t: "診断する", d: "走力・用途・予算、6つの質問から。おすすめの順番は、答えだけで決まります" },
            { href: "/shoes/compare", t: "くらべる", d: "2〜3足を並べて、重量・ドロップ・価格を" },
            { href: "/shoes", t: "研究所で探す", d: "悩みから、メーカーから、前のモデルとの違いから" },
          ].map((x) => (
            <li key={x.href}>
              <Link href={x.href} className="at-index__row">
                <span className="at-index__t">{x.t}</span>
                <span className="at-index__d">{x.d}</span>
                <Arrow className="at-index__a" />
              </Link>
            </li>
          ))}
        </ol>

        <div className="at-shoes__grid at-grid">
          <div className="at-shoes__worries">
            <p className="at-label">悩みから選ぶ</p>
            <ul role="list">
              {shoePurposes.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link href={`/shoes/purpose/${p.id}`}>
                    <span className="at-q">{p.question}</span>
                    <span className="at-q__t">{p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {confirmed.length ? (
            <div className="at-shoes__models">
              <p className="at-label">数値を確認したモデル</p>
              <table className="at-ledger">
                <caption className="sr-only">数値を確認したモデルと価格</caption>
                <tbody>
                  {confirmed.map((m) => {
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
              <p className="at-note">価格は税込の定価。確認日と出典は各ページに。</p>
            </div>
          ) : null}
        </div>

        <div className="at-shoes__foot at-grid">
          <div className="at-shoes__deals">
            <p className="at-label at-label--accent">セール</p>
            {activeSales.length ? (
              <ul role="list" className="at-deals">
                {activeSales.slice(0, 3).map((s) => (
                  <li key={s.id}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      <span>{s.title}</span>
                      <span className="at-note">
                        {s.shop}・{formatDate(s.endsAt)}まで
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="at-note">いま、お知らせできるセールはありません。確認できたものだけを、確認日とともに載せます。</p>
            )}
            <Link href="/deals" className="at-link">
              セール情報 <Arrow />
            </Link>
          </div>
          <div className="at-shoes__blog">
            {amebloEntries.length ? (
              <AmebloList
                entries={amebloEntries.slice(0, 3)}
                blogUrl={amebloUrl()}
                blogTitle={social.ameblo.title}
                heading="モデルごとの詳細と、価格の動き"
                placement="home-shoes"
                compact
              />
            ) : amebloUrl() ? (
              <div data-placement="home-shoes">
                <p className="at-label">モデルごとの詳細と、価格の動き</p>
                <a href={amebloUrl()!} target="_blank" rel="noopener noreferrer" className="at-link">
                  アメブロ「{social.ameblo.title}」で読む
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* ============================================================ 夕暮れ */}
      <section className="at-chapter at-tone-dusk" aria-labelledby="ch-dusk">
        <ChapterMark id="ch-dusk" light="夕暮れ" what="道具と、からだ" />
        <div className="at-diptych at-grid">
          <Plate id="own-park-evening" className="at-diptych__a" sizes="(min-width: 1024px) 40vw, 100vw" drift />
          <Plate id="own-river-evening" className="at-diptych__b" sizes="(min-width: 1024px) 30vw, 100vw" drift />
        </div>

        <div className="at-gear at-grid">
          <h2 className="at-h2 at-gear__title" data-reveal>
            <span>持ち物は、</span>
            <span>少なくていい。</span>
          </h2>
          <ul role="list" className="at-gear__list">
            {gearScenes.map((s) => (
              <li key={s.slug}>
                <Link href={`/gear/scene/${s.slug}`}>
                  <span className="at-q">{s.title}</span>
                  <span className="at-q__t">
                    {s.picks
                      .map((p) => gearCategories.find((g) => g.slug === p.gear)?.name)
                      .filter(Boolean)
                      .join("・")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="at-gear__more">
            <Link href="/gear" className="at-link">
              補給と道具 <Arrow />
            </Link>
          </p>
        </div>

        <div className="at-care at-grid">
          <h2 className="at-quote" data-reveal>
            <span>痛みは、</span>
            <span>止まる合図。</span>
          </h2>
          <div className="at-care__body">
            <p>
              健康寿命、からだのケア。速くなるためではなく、何年先も走っているための知識です。医学的な根拠と個人の経験を分けて書き、診断や治療の代わりにはしません。
            </p>
            {knee ? (
              <Link href={`/articles/${knee.slug}`} className="at-link">
                {knee.title} <Arrow />
              </Link>
            ) : null}
            <Link href="/care" className="at-link">
              長く走るための記事 <Arrow />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================ 夜 */}
      <section className="at-chapter at-tone-night" aria-labelledby="ch-night">
        <div className="at-night">
          <Plate id="own-dome-night" className="at-night__plate" sizes="100vw" drift />
          <div className="at-night__text">
            <ChapterMark id="ch-night" light="夜" what="広島を走る" />
            <h2 className="at-statement at-statement--light">
              <span>川の街の、</span>
              <span>いつもの道。</span>
            </h2>
          </div>
        </div>

        <div className="at-courses at-grid">
          {bigCourse ? (
            <Link href={`/courses/${bigCourse.slug}`} className="at-course-big" data-reveal>
              <Plate id={bigCourse.photo} className="at-course-big__plate" sizes="(min-width: 1024px) 46vw, 100vw" caption={false} />
              <span className="at-label">コース図鑑から</span>
              <CourseLine c={bigCourse} big />
            </Link>
          ) : null}
          <ul role="list" className="at-course-list">
            {restCourses.map((c) => (
              <li key={c.slug}>
                <Link href={`/courses/${c.slug}`}>
                  <CourseLine c={c} />
                </Link>
              </li>
            ))}
            <li>
              <Link href="/courses" className="at-link">
                広島ランニングコース図鑑 <Arrow />
              </Link>
            </li>
          </ul>
        </div>

        {/* 広島を走る写真の続き。商品やセールへはつなげない */}
        {igPosts.length ? (
          <div className="at-ig">
            <InstagramGallery posts={igPosts} profileUrl={instagramUrl()} username={social.instagram.username} />
          </div>
        ) : null}

        <div className="at-tools at-grid">
          <p className="at-label">さわってみる</p>
          <ul role="list" className="at-tools__list">
            {[
              { href: "/tools/my-shoes", t: "履いている靴を、記録する", d: "距離と用途と、自分で決めた見直しの目安。まだ履ける靴は、まだ履ける" },
              { href: "/tools/pace", t: "ペース配分を試す", d: "後半上げ・イーブン・前半貯金を、グラフで" },
              { href: "/tools/log", t: "走った記録を、静かに残す", d: "週ごとの距離とペース。端末の中だけに保存" },
            ].map((x) => (
              <li key={x.href}>
                <Link href={x.href}>
                  <span className="at-q">{x.t}</span>
                  <span className="at-q__t">{x.d}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <Plate id="own-park-night" className="at-interlude" sizes="100vw" drift />

        <div className="at-latest at-grid">
          <p className="at-label">新しい記事</p>
          <ol role="list" className="at-latest__list">
            {latest.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`}>
                  <time dateTime={a.updatedAt} className="num">
                    {a.updatedAt.replaceAll("-", ".")}
                  </time>
                  <span className="at-latest__title">{a.title}</span>
                  <span className="at-latest__cat">{categories[a.category].name}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="at-about at-grid">
          <p className="at-label">つくっている人</p>
          <p className="at-about__lead">
            <span>飾らない。</span>
            <span>気取らない。</span>
            <span>力まない。</span>
          </p>
          <p className="at-about__text">
            高価なウェアも、最新のシューズも、速いタイムも、なくていい。普通の街、いつもの道、使い慣れたシューズ。そこにある美しさを、走りながら見つけにいく。
          </p>
          <p className="at-about__text">
            広島在住、40代の市民ランナー。トップアスリートではありません。膝の痛みも、続かない時期も、限られた予算も知っています。わからないことは、わからないと書きます。
          </p>
          <p className="at-links at-about__links">
            <Link href="/start" className="at-link">
              はじめてのランニング <Arrow />
            </Link>
            <Link href="/about" className="at-link">
              運営者と編集方針 <Arrow />
            </Link>
            {instagramUrl() ? (
              <a href={instagramUrl()!} target="_blank" rel="noopener noreferrer" className="at-link">
                Instagram @{social.instagram.username}
              </a>
            ) : null}
          </p>
        </div>
      </section>
    </div>
  );
}

/** 章の印：光のようす（日なた・夕暮れ・夜）と、その章で扱うこと */
function ChapterMark({ id, light, what }: { id: string; light: string; what: string }) {
  return (
    <p className="at-mark" id={id}>
      <span className="at-mark__light">{light}</span>
      <span className="at-mark__rule" aria-hidden="true" />
      <span className="at-mark__what">{what}</span>
    </p>
  );
}

function CourseLine({ c, big }: { c: (typeof courses)[number]; big?: boolean }) {
  const s = courseStats(c);
  return (
    <span className={`at-course ${big ? "at-course--big" : ""}`}>
      <span className="at-course__name">{c.name}</span>
      {s && c.route ? (
        <span className="at-course__nums num">
          {s.distanceKm.toFixed(1)}km・{ROUTE_KIND_LABEL[c.route.kind]}
          {s.elevationGainM ? `・上り${s.elevationGainM}m` : "・ほぼ平ら"}
        </span>
      ) : null}
    </span>
  );
}
