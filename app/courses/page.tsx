import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Photo, PlateLines, creditText } from "@/components/Photo";
import { categories } from "@/content/categories";
import { publicCourses } from "@/content/courses";
import { getPhoto } from "@/content/photos";
import { getArticlesByCategory } from "@/lib/articles";
import { courseMapItem, courseStats, courseSummary, ROUTE_KIND_LABEL } from "@/lib/course-stats";
import { MOOD_RULES, MOODS, RELIABILITY, moodsOf, reliabilityOf } from "@/lib/course-moods";
import { CourseFilter, type FilterMeta } from "@/components/CourseFilter";
import { buildMetadata } from "@/lib/seo";
import { SEASONS, SEASON_MIN_ITEMS, seasonOf } from "@/content/seasons";
import { getArticles } from "@/lib/articles";

const cat = categories.hiroshima;
export const metadata = buildMetadata({
  title: "広島ランニングコース図鑑｜距離・高低差・アクセス",
  description:
    "太田川の川沿い、広島城、平和記念公園、宇品の海辺、牛田山、比治山。広島のランニングコースを、地図データから計算した距離と高低差、アクセスとともに紹介します。",
  path: cat.path,
  photo: "own-river-evening",
});

const COVER = "own-river-evening";

// 季節の表示を切り替えるため、1日ごとにつくり直す
export const revalidate = 86400;

export default function CoursesPage() {
  const list = publicCourses();
  const articles = getArticlesByCategory("hiroshima");
  const cover = getPhoto(COVER);
  const summaries = list.map((c) => courseSummary(c));
  const meta: FilterMeta[] = summaries.map((m) => ({ slug: m.slug, moods: moodsOf(m), km: m.km, wards: m.wards, reliability: reliabilityOf(m.status) }));
  const wards = [...new Set(summaries.flatMap((m) => m.wards))];
  const mapItems = list.map((c) => courseMapItem(c, c.photo ? getPhoto(c.photo)?.src : undefined));
  return (
    <div className="cx">
      <header className="cg-cover cx-cover">
        <Photo id={COVER} ratio="4/5" sizes="100vw" priority caption={false} className="cg-cover__photo" />
        <div className="cg-cover__text">
          <p className="cg-cover__area">広島ランニングコース図鑑</p>
          <h1 className="cg-cover__name">
            <span className="wb">川の街を、</span>
            <span className="wb">走る。</span>
          </h1>
          <p className="cg-cover__catch">六つの川が流れるデルタの街の、川沿い、お城、公園、海辺、山。</p>
        </div>
      </header>
      {cover?.credit.kind === "licensed" ? (
        <p className="credit wrap">
          {cover.caption}
          <a href={cover.credit.sourceUrl} target="_blank" rel="noopener noreferrer">
            {creditText(cover)}
          </a>
        </p>
      ) : null}

      <div className="wrap">
        <Breadcrumbs items={[{ name: cat.name, path: cat.path }]} />
        <p className="cg-lede cx-lede">
          運営者が実際に走った「実走済み」、地図データから作った「想定ルート」、場所だけを紹介している「調査中」を分けて載せています。距離と高低差は、地図データ（OpenStreetMap・国土地理院）から計算した値です。
        </p>

        <p className="cx-entry">
          <Link href="/courses/today" className="at-link">
            時間と気分から「今日の一本」を選ぶ
          </Link>
          <Link href="/courses/mine" className="at-link">
            自分だけのコース図鑑
          </Link>
        </p>

        <CourseFilter meta={meta} wards={wards} mapItems={mapItems}>
          {list.map((c, i) => {
            const s = courseStats(c);
            const rel = reliabilityOf(c.status);
            return (
                <Link key={c.slug} href={`/courses/${c.slug}`} className="cx-item">
                  <div className="cx-item__media">
                    {c.photo ? (
                      <Photo id={c.photo} ratio="4/3" sizes="(min-width: 960px) 40vw, 100vw" caption={false} />
                    ) : (
                      <figure className="photo photo--plate">
                        <div className="photo__frame plate" style={{ aspectRatio: "4/3" }}>
                          <PlateLines />
                          {c.route ? (
                            // 写真がないコースは、ルートの地図を見せる
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.route.map.src} alt="" className="cx-item__map" loading="lazy" />
                          ) : (
                            <span className="plate__title">{c.name}</span>
                          )}
                        </div>
                      </figure>
                    )}
                  </div>
                  <div className="cx-item__text">
                    <p className="cx-item__area">
                      <span className={`cx-trust cx-trust--${rel}`}>{RELIABILITY[rel].label}</span>
                      {c.area}
                    </p>
                    <h2 className="cx-item__name">{c.name}</h2>
                    <p className="cx-item__catch">{c.catch}</p>
                    {s && c.route ? (
                      <p className="cx-item__nums">
                        <span>
                          <span className="num">{s.distanceKm.toFixed(1)}</span>km・{ROUTE_KIND_LABEL[c.route.kind]}
                        </span>
                        <span>
                          累積標高 <span className="num">{s.elevationGainM}</span>m
                        </span>
                      </p>
                    ) : (
                      <p className="cx-item__nums cx-item__nums--muted">{c.itinerary ? "片道・経由地と登山口の案内" : "ルートを調査中"}</p>
                    )}
                    {MOODS.map((m) => {
                      const why = MOOD_RULES[m.id](summaries[i]!);
                      return why ? (
                        <p key={m.id} className="cx-why" data-mood={m.id}>
                          {why}
                        </p>
                      ) : null;
                    })}
                  </div>
                </Link>
            );
          })}
        </CourseFilter>

        {(() => {
          const season = seasonOf(new Date());
          const info = SEASONS[season];
          const seasonCourses = list.filter((c) => c.seasonNotes?.[season]);
          const seasonReads = getArticles().filter((a) => a.seasons.includes(season) && a.seasons.length < 4);
          if (seasonCourses.length + seasonReads.length < SEASON_MIN_ITEMS) return null;
          return (
            <section className="cg-section cs-season" aria-labelledby="season">
              <p className="eyebrow">季節を走る。</p>
              <h2 className="cg-h2" id="season">
                {info.title}
              </h2>
              <p className="cs-season__lede">{info.lede}</p>
              <ul role="list" className="reads">
                {seasonCourses.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/courses/${c.slug}`} className="read">
                      <span className="read__title">{c.name}</span>
                      <span className="cs-season__note">{c.seasonNotes![season]}</span>
                    </Link>
                  </li>
                ))}
                {seasonReads.map((a) => (
                  <li key={a.slug}>
                    <Link href={`/articles/${a.slug}`} className="read">
                      <span className="read__title">{a.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })()}

        {articles.length ? (
          <section className="cg-section" aria-labelledby="read">
            <p className="eyebrow" id="read">
              広島で走る前に
            </p>
            <ul role="list" className="reads">
              {articles.map((a) => (
                <li key={a.slug}>
                  <Link href={`/articles/${a.slug}`} className="read">
                    <span className="read__title">{a.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
