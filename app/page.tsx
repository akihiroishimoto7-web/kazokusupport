import Link from "next/link";
import { Plate } from "@/components/Plate";
import { Arrow } from "@/components/Arrow";
import { courses, publicCourses } from "@/content/courses";
import { sales } from "@/content/sales";
import { activeSales } from "@/lib/sales";
import { getShoe } from "@/content/shoes";
import { categories } from "@/content/categories";
import { featuredEssay } from "@/content/home";
import { features } from "@/content/features";
import { getArticle } from "@/lib/articles";
import { courseStats, jogMinutes, ROUTE_KIND_LABEL } from "@/lib/course-stats";
import { pickTodayCourse, RELIABILITY, reliabilityOf } from "@/lib/course-moods";
import { formatDate } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";
import { AmebloList } from "@/components/SocialSections";
import { getAmebloEntries } from "@/lib/ameblo";
import { isRecommendableDeal, linkEntries } from "@/lib/ameblo-match";
import { social, amebloUrl, instagramUrl } from "@/content/social";

export const metadata = buildMetadata({ path: "/" });

// アメブロの新着と「今日のコース」を反映するため、1時間ごとにつくり直します
export const revalidate = 3600;

/**
 * トップページ：雑誌の表紙と目次。
 * 表紙 → 今日のコース → 特集 → シューズ → 走ること、生きること → つくっている人。
 * 背景の色は、日なた（生成り）から夜（墨）へ移っていく。
 * 掲載するものは厳選する。詳しい一覧は、それぞれの入口（コース図鑑・研究所・LIFE）に任せる。
 * 設計の考え方は docs/design/system.md
 */
export default async function HomePage() {
  // NB のセール記事は D 幅と明記されたものだけ（2E・4E・幅不明は、セールの推薦として出さない）
  const rawEntries = await getAmebloEntries(20);
  const okUrls = new Set(linkEntries(rawEntries).filter(isRecommendableDeal).map((e) => e.url));
  const amebloEntries = rawEntries.filter((e) => okUrls.has(e.url));
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  const route = pickTodayCourse(courses, now);
  const routeStats = route ? courseStats(route) : null;
  const courseCount = publicCourses().length;

  const feature = features[0];
  const columns = ["column-kipchoge-form", "column-osako-style"].map((s) => getArticle(s)).filter((a): a is NonNullable<typeof a> => Boolean(a));

  const activeSaleList = activeSales(sales, (slug) => getShoe(slug)?.brand ?? "", today);

  const essay = getArticle(featuredEssay);
  const lifeReads = ["start-first-week", "care-knee-pain", "start-make-it-habit"].map((s) => getArticle(s)).filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <div className="at hm">
      {/* ============================================================ 01 表紙 */}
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

      {/* ============================================================ 02 今日のコース */}
      {route && routeStats && route.route ? (
        <section className="at-chapter at-tone-sun hm-route" aria-labelledby="route-title">
          <div className="at-grid">
            <h2 className="hm-ask" id="route-title">
              今日、どこを走ろう。
            </h2>
            <Link href={`/courses/${route.slug}`} className="hm-route__visual" data-reveal>
              {route.photo ? (
                <Plate id={route.photo} className="hm-route__plate" sizes="(min-width: 900px) 55vw, 100vw" caption={false} />
              ) : (
                // 写真のないコースは、ルートの地図を見せる（簡潔な地図）
                // eslint-disable-next-line @next/next/no-img-element
                <img src={route.route.map.src} alt={`${route.name}のルートの地図`} className="hm-route__map" loading="lazy" width={route.route.map.width} height={route.route.map.height} />
              )}
            </Link>
            <div className="hm-route__text">
              <p className="at-label">{RELIABILITY[reliabilityOf(route.status)].label}　{route.area}</p>
              <h3 className="hm-route__name">
                <Link href={`/courses/${route.slug}`}>{route.name}</Link>
              </h3>
              <p className="hm-route__nums num">
                {routeStats.distanceKm.toFixed(1)}km・{ROUTE_KIND_LABEL[route.route.kind]}
                <span>ゆっくり走って {jogMinutes(routeStats.distanceKm).join("〜")}分</span>
              </p>
              <p className="hm-route__catch">{route.catch}</p>
              <p className="at-links">
                <Link href={`/courses/${route.slug}`} className="at-link">
                  この道を見る <Arrow />
                </Link>
                <Link href="/courses/today" className="at-link">
                  時間と気分から選ぶ <Arrow />
                </Link>
                <Link href="/courses" className="at-link">
                  広島ランニングコース図鑑（{courseCount}コース） <Arrow />
                </Link>
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* ============================================================ 03 特集 */}
      {feature ? (
        <section className="at-chapter at-tone-paper hm-feature" aria-labelledby="feature-title">
          <Link href={feature.path} className="at-feature" data-reveal>
            <span className="at-feature__word latin" aria-hidden="true">
              {feature.title}
            </span>
            <span className="at-feature__meta at-grid">
              <span className="at-label">特集</span>
              <span className="at-feature__title" id="feature-title">
                <span className="sr-only">{feature.title}｜</span>
                {feature.subtitle}
              </span>
              <span className="at-feature__desc">{feature.description}</span>
              <span className="at-link">
                特集を読む <Arrow />
              </span>
            </span>
          </Link>
          {columns.length ? (
            <ul role="list" className="hm-also at-grid">
              {columns.map((c) => (
                <li key={c.slug}>
                  <Link href={`/articles/${c.slug}`}>
                    <span className="at-label">{c.slug === "column-kipchoge-form" ? "美しく走る。" : "コラム"}</span>
                    <span className="hm-also__title">{c.title}</span>
                    {c.lede ? <span className="hm-also__lede">{c.lede}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {/* ============================================================ 04 シューズ */}
      <section className="at-chapter at-tone-white at-shoes hm-shoes" aria-labelledby="shoes-title">
        <div className="at-grid">
          <h2 className="at-statement" id="shoes-title" data-reveal>
            <span>高い一足より、</span>
            <span>合う一足。</span>
          </h2>
          <p className="at-shoes__intro">メーカー公式と、信頼できる販売店の記載だけで、数値を確かめています。買わなくていい理由も、同じだけ書きます。</p>
        </div>

        <ol className="at-index at-grid" role="list">
          {[
            { href: "/tools/shoe-finder", t: "自分に合う一足を、診断する", d: "6つの質問から。おすすめの順番は、答えだけで決まります" },
            { href: "/shoes/compare", t: "シューズを、くらべる", d: "重量・ドロップ・価格を、出典つきで並べる" },
            { href: "/shoes", t: "ランニングシューズ研究所を見る", d: "悩みから、メーカーから、前のモデルとの違いから" },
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

        <div className="hm-shoes__foot at-grid">
          {/* セール：確認できた有効なものがあるときだけ出す */}
          {activeSaleList.length ? (
            <div className="hm-shoes__deals">
              <p className="at-label at-label--accent">セール</p>
              <ul role="list" className="at-deals">
                {activeSaleList.slice(0, 3).map((s) => (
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
            </div>
          ) : null}
          <div className="hm-shoes__blog">
            {amebloEntries.length ? (
              <AmebloList
                entries={amebloEntries.slice(0, 3)}
                blogUrl={amebloUrl()}
                blogTitle={social.ameblo.title}
                heading="モデルごとの詳細と、価格の動き（アメブロ）"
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

      {/* ============================================================ 05 走ること、生きること */}
      <section className="at-chapter at-tone-dusk hm-life" aria-labelledby="life-title">
        <div className="at-grid">
          <h2 className="at-statement" id="life-title" data-reveal>
            <span>走ること、</span>
            <span>生きること。</span>
          </h2>
        </div>
        {essay ? (
          <article className="at-spread at-grid hm-life__lead">
            {essay.hero ? <Plate id={essay.hero} className="at-spread__plate" sizes="(min-width: 1024px) 58vw, 100vw" /> : null}
            <div className="at-spread__text">
              <p className="at-label">{categories[essay.category].name}</p>
              <h3 className="at-h2">
                <Link href={`/articles/${essay.slug}`}>{essay.title}</Link>
              </h3>
              {essay.lede ?? essay.description ? <p className="at-lede">{essay.lede ?? essay.description}</p> : null}
            </div>
          </article>
        ) : null}
        <ul role="list" className="hm-reads at-grid">
          {lifeReads.map((a) => (
            <li key={a.slug}>
              <Link href={`/articles/${a.slug}`}>
                <span className="at-label">{categories[a.category].name}</span>
                <span className="hm-reads__title">{a.title}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="at-grid hm-life__more">
          <Link href="/life" className="at-link">
            読みもの・はじめてのランニング・からだのこと <Arrow />
          </Link>
        </p>
      </section>

      {/* ============================================================ 06 つくっている人 */}
      <section className="at-chapter at-tone-night hm-about" aria-labelledby="about-title">
        {/* 夕暮れから夜へ。一日の終わりの、いつもの道 */}
        <div className="at-night">
          <Plate id="own-dome-night" className="at-night__plate" sizes="100vw" drift />
          <div className="at-night__text">
            <p className="at-statement at-statement--light">
              <span>川の街の、</span>
              <span>いつもの道。</span>
            </p>
          </div>
        </div>
        <div className="at-about at-grid">
          <h2 className="at-about__lead" id="about-title">
            <span>飾らない。</span>
            <span>気取らない。</span>
            <span>力まない。</span>
          </h2>
          <p className="at-about__text">
            広島に暮らす、40代の市民ランナーがつくっています。トップアスリートではありません。いつもの道を走り、悩み、シューズを試しながら、わかったことだけを書いています。わからないことは、わからないと書きます。
          </p>
          <p className="at-links at-about__links">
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
