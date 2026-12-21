import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Photo, creditText } from "@/components/Photo";
import { FactValue } from "@/components/FactValue";
import { Arrow } from "@/components/Arrow";
import { JsonLd } from "@/components/JsonLd";
import { courses, getCourse, indexableCourse, publicCourses } from "@/content/courses";
import { getPurpose } from "@/content/brands";
import { getPhoto } from "@/content/photos";
import { getArticle, getArticlesByCategory } from "@/lib/articles";
import { courseStats, courseSummary, hikeMinutes, jogMinutes, routeOnMap, ROUTE_KIND_LABEL } from "@/lib/course-stats";
import { CourseExplorer } from "@/components/CourseExplorer";
import { formatDate } from "@/lib/format";
import { buildMetadata, placeJsonLd } from "@/lib/seo";
import type { Course } from "@/lib/types";
import { RELIABILITY, reliabilityOf } from "@/lib/course-moods";
import { shoeTypeFor } from "@/lib/course-shoes";
import { CourseSave } from "@/components/CourseSave";
import { PaceTimes } from "@/components/PaceTimes";
import { getShoe } from "@/content/shoes";

type Params = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => publicCourses().map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const c = getCourse(slug);
  if (!c || c.status === "draft") return {};
  const s = courseStats(c);
  const dist = s ? `約${s.distanceKm.toFixed(1)}km（${ROUTE_KIND_LABEL[c.route!.kind]}）。` : "";
  return buildMetadata({
    title: c.itinerary ? `${c.name}｜${c.itinerary.from.name}から${c.itinerary.to.name}へ（${c.itinerary.kind}）` : `${c.name}のランニングコース｜距離・高低差・アクセス`,
    description: `${c.catch}。${dist}${c.description.slice(0, 70)}`,
    path: `/courses/${c.slug}`,
    photo: c.photo,
    noindex: !indexableCourse(c),
  });
}

const dots = (n: number) => "●".repeat(n) + "○".repeat(5 - n);

const FACT_ROWS: { key: keyof Course["facts"]; label: string }[] = [
  { key: "start", label: "スタート地点" },
  { key: "access", label: "公共交通機関" },
  { key: "toilets", label: "トイレ" },
  { key: "water", label: "自動販売機・給水" },
  { key: "surface", label: "路面" },
  { key: "signals", label: "信号" },
  { key: "shade", label: "日陰" },
  { key: "nightSafety", label: "夜間" },
  { key: "bestTime", label: "おすすめの時間帯" },
];

/** 未確認でも必ず表示する、安全に関わる項目 */
const SAFETY_KEYS: (keyof Course["facts"])[] = ["signals", "nightSafety"];

export default async function CoursePage({ params }: Params) {
  const { slug } = await params;
  const c = getCourse(slug);
  if (!c || c.status === "draft") notFound();
  const stats = courseStats(c);
  const points = routeOnMap(c);
  const photo = getPhoto(c.photo);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.mapQuery)}`;
  // 関連記事：指定がなければ、「広島で走る前に」の記事から自動で
  const related = (c.relatedArticles.length ? c.relatedArticles.map((s) => getArticle(s)) : getArticlesByCategory("hiroshima").slice(0, 3)).filter(Boolean);
  const others = courses.filter((x) => x.slug !== c.slug && x.status !== "draft");
  const hilly = Boolean(stats && (stats.elevationGainM ?? 0) >= 100);
  const [minA, minB] = stats ? (hilly ? hikeMinutes(stats.distanceKm, stats.elevationGainM ?? 0) : jogMinutes(stats.distanceKm)) : [0, 0];

  return (
    <article className="cg">
      {/* 表紙 */}
      <header className={`cg-cover ${photo ? "" : "cg-cover--plain"}`}>
        {photo ? <Photo id={c.photo} ratio="4/5" sizes="100vw" priority caption={false} className="cg-cover__photo" /> : null}
        <div className="cg-cover__text">
          <p className="cg-cover__area">広島市{c.area}</p>
          <h1 className="cg-cover__name">{c.name}</h1>
          <p className="cg-cover__catch">{c.catch}</p>
          <p className={`cg-trust cg-trust--${reliabilityOf(c.status)}`}>
            <span className="cg-trust__label">{RELIABILITY[reliabilityOf(c.status)].label}</span>
            <span className="cg-trust__note">{RELIABILITY[reliabilityOf(c.status)].note}</span>
          </p>
          {c.itinerary ? (
            <dl className="cg-journey">
              <div>
                <dt>出発</dt>
                <dd>{c.itinerary.from.name}</dd>
              </div>
              <div>
                <dt>到着</dt>
                <dd>{c.itinerary.to.name}</dd>
              </div>
              <div>
                <dt>ルート</dt>
                <dd>{c.itinerary.kind}</dd>
              </div>
            </dl>
          ) : null}
        </div>
      </header>
      {photo?.credit.kind === "licensed" ? (
        <p className="credit wrap">
          {photo.caption}
          <a href={photo.credit.sourceUrl} target="_blank" rel="noopener noreferrer">
            {creditText(photo)}
          </a>
        </p>
      ) : null}

      <div className="wrap cg-body">
        <Breadcrumbs
          items={[
            { name: "広島ランニングコース図鑑", path: "/courses" },
            { name: c.name, path: `/courses/${c.slug}` },
          ]}
        />

        {/* 数字で見る */}
        {stats && c.route ? (
          <dl className="cg-stats" aria-label="コースの数字">
            <div>
              <dt>距離（{ROUTE_KIND_LABEL[c.route.kind]}）</dt>
              <dd>
                <span className="num">{stats.distanceKm.toFixed(1)}</span>
                <small>km</small>
              </dd>
            </div>
            <div>
              <dt>累積標高</dt>
              <dd>
                <span className="num">{stats.elevationGainM ?? "—"}</span>
                <small>m</small>
              </dd>
            </div>
            <div>
              <dt>{hilly ? "歩いて上ると" : "ゆっくり走ると"}</dt>
              <dd>
                <span className="num">
                  {minA}〜{minB}
                </span>
                <small>分</small>
              </dd>
            </div>
            {/* おすすめ度は、運営者が走ったコースだけに出す（未走のルートに根拠のない評価をつけない） */}
            {c.status === "surveyed" && c.beginnerScore.value ? (
              <div>
                <dt>初心者へのおすすめ（運営者の目安）</dt>
                <dd className="cg-stats__dots">{dots(c.beginnerScore.value)}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        {stats ? (
          <p className="cg-stats__note">
            OpenStreetMap の道路データと国土地理院の標高データから計算した値です。{hilly ? "上りの多いルートのため、所要時間は歩く場合の目安（時速5km＋上り600mごとに1時間）で計算しています。" : "所要時間は1kmあたり7〜8分で計算しています。"}
            {c.status === "surveyed" ? "線は、運営者が通った記録の画面をもとに、地図データの道に沿って起こした目安です。" : "運営者はまだ走っていません。"}
          </p>
        ) : null}

        {c.story ? (
          <section className="cg-story" aria-label="編集者から">
            <p className="cg-story__headline">{c.story.headline}</p>
            <p className="cg-story__text">{c.story.text}</p>
          </section>
        ) : null}

        <p className="cg-lede">{c.description}</p>

        <CourseSave slug={c.slug} />

        {c.route && stats ? (
          <section className="cg-section" aria-labelledby="time">
            <p className="eyebrow">走る前に</p>
            <h2 className="cg-h2" id="time">
              出発・ゴールと、時間の目安
            </h2>
            <dl className="cg-points">
              <div>
                <dt>出発</dt>
                <dd>{c.facts.start.value ?? "未確認"}</dd>
              </div>
              {c.route.kind === "one-way" ? (
                <div>
                  <dt>ゴール</dt>
                  <dd>{c.route.goal ?? "未確認"}（片道）</dd>
                </div>
              ) : c.route.kind === "out-and-back" ? (
                <>
                  <div>
                    <dt>折り返し</dt>
                    <dd>{c.route.turn ?? "未確認"}</dd>
                  </div>
                  <div>
                    <dt>ゴール</dt>
                    <dd>出発地点に戻る（往復）</dd>
                  </div>
                </>
              ) : (
                <div>
                  <dt>ゴール</dt>
                  <dd>出発地点に戻る（周回）</dd>
                </div>
              )}
              <div>
                <dt>ルート</dt>
                <dd>{c.route.summary}</dd>
              </div>
            </dl>
            <PaceTimes km={stats.distanceKm} gainM={stats.elevationGainM ?? 0} kind={c.route.kind} />
          </section>
        ) : null}

        {c.status === "outline" ? (
          <aside className="state-note">
            <p>このコースはまだ情報を調査中です。距離やルートは、確認できしだい掲載します。</p>
          </aside>
        ) : null}

        {c.itinerary?.closure ? (
          <section className="cg-closure" aria-labelledby="closure">
            <h2 className="cg-closure__h" id="closure">
              通行規制
            </h2>
            <p>{c.itinerary.closure.text}</p>
            <blockquote className="cg-closure__quote">
              <p>「{c.itinerary.closure.quote}」</p>
              <footer>
                {c.itinerary.closure.source.url ? (
                  <a href={c.itinerary.closure.source.url} target="_blank" rel="noopener noreferrer">
                    {c.itinerary.closure.source.publisher}「{c.itinerary.closure.source.title}」
                  </a>
                ) : (
                  c.itinerary.closure.source.title
                )}
                {c.itinerary.closure.source.checkedAt ? `（${formatDate(c.itinerary.closure.source.checkedAt)}確認）` : null}
              </footer>
            </blockquote>
          </section>
        ) : null}

        {c.itinerary ? (
          <section className="cg-section" aria-labelledby="itinerary">
            <p className="eyebrow">道順</p>
            <h2 className="cg-h2" id="itinerary">
              {c.itinerary.from.name}から、{c.itinerary.to.name}へ
            </h2>
            <ol className="cg-legs">
              {c.itinerary.legs.map((leg) => (
                <li key={leg.title}>
                  <p className="cg-legs__t">{leg.title}</p>
                  <p className="cg-legs__d">{leg.text}</p>
                </li>
              ))}
            </ol>
            <p className="cg-stats__note">{c.itinerary.notice}</p>
            <h3 className="cg-h3">広島市の登山口の案内図</h3>
            <ul role="list" className="cg-maps">
              {c.itinerary.accessMaps.map((m) => (
                <li key={m.url}>
                  <a href={m.url} target="_blank" rel="noopener noreferrer">
                    {m.name}
                    <span className="cg-maps__kind">{m.url.endsWith(".pdf") ? "PDF" : "画像"}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* 地図 */}
        {c.route && stats ? (
          <section className="cg-section" aria-labelledby="map">
            <p className="eyebrow">ルート</p>
            <h2 className="cg-h2" id="map">
              {c.route.summary}
            </h2>
            {points ? (
              <CourseExplorer name={c.name} map={c.route.map} points={points} summary={c.route.summary} />
            ) : null}
            <p className="cg-map__note">
              白い丸が出発点です。{c.route.note} 地図：
              <a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">
                地理院タイル（淡色地図）
              </a>
              を加工して作成。ルート：© OpenStreetMap contributors。標高：国土地理院
            </p>
            <div className="cg-map__actions">
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn--line">
                地図アプリで開く
              </a>
              <a href={`/gpx/${c.route.gpx}`} download className="btn btn--line">
                GPXをダウンロード
              </a>
            </div>
          </section>
        ) : (
          <p className="cg-section">
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn--line">
              地図アプリで場所を開く
            </a>
          </p>
        )}

        {c.features.length ? (
          <section className="cg-section" aria-labelledby="features">
            <p className="eyebrow">このコースのよさ</p>
            <h2 className="cg-h2" id="features">
              特徴
            </h2>
            <ul role="list" className="cg-list">
              {c.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {(() => {
          const t = shoeTypeFor(courseSummary(c));
          const worn = c.runReport?.shoes ? getShoe(c.runReport.shoes) : undefined;
          return (
            <section className="cg-section" aria-labelledby="shoes">
              <p className="eyebrow">足もと</p>
              <h2 className="cg-h2" id="shoes">
                このコースに合うシューズ
              </h2>
              {worn || c.runReport?.shoes ? (
                <div className="cg-worn">
                  <p className="cg-worn__label">運営者が実際に履いて走ったシューズ</p>
                  <p className="cg-worn__name">{worn ? <Link href={`/shoes/${worn.slug}`}>{worn.series}</Link> : c.runReport!.shoes}</p>
                </div>
              ) : null}
              <div className="cg-type">
                <p className="cg-type__label">コースの特徴から（タイプの目安）</p>
                <p className="cg-type__name">{t.type}</p>
                <p className="cg-type__why">{t.why}</p>
                {t.purpose ? (
                  <Link href={`/shoes/purpose/${t.purpose}`} className="more__link">
                    「{getPurpose(t.purpose).title}」のシューズを見る <Arrow />
                  </Link>
                ) : null}
              </div>
              {c.shoes.length ? (
                <ul role="list" className="cg-shoes">
                  {c.shoes.map((s) => (
                    <li key={s.text}>
                      <p>{s.text}</p>
                      {s.purpose && s.purpose !== t.purpose ? (
                        <Link href={`/shoes/purpose/${s.purpose}`} className="more__link">
                          「{getPurpose(s.purpose).title}」のシューズを見る <Arrow />
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="cg-type__note">いまのシューズで走れるなら、それで十分です。買い替えは、すり減りや痛みが気になってからで。</p>
            </section>
          );
        })()}

        <section className="cg-section" aria-labelledby="facts">
          <p className="eyebrow">出かける前に</p>
          <h2 className="cg-h2" id="facts">
            アクセスと設備
          </h2>
          <p className="cg-stats__note cg-facts-note">
            公式の案内などの出典で確かめた値には印をつけず、地図データや一般的な目安にもとづく推定には「要確認」をつけています。現地での確認は、確かめた日とともに書き足していきます。情報源はページの最後にまとめています。
          </p>
          <dl className="spec-table">
            {c.facts.hills.value != null ? (
              <div>
                <dt>坂道</dt>
                <dd>
                  <FactValue fact={c.facts.hills} compact />
                </dd>
              </div>
            ) : null}
            {c.status === "surveyed" && c.difficulty.value ? (
              <div>
                <dt>難易度（運営者の目安）</dt>
                <dd>
                  <FactValue fact={c.difficulty} format={(v) => dots(v)} compact />
                </dd>
              </div>
            ) : null}
            {FACT_ROWS.filter((r) => c.facts[r.key].value != null || SAFETY_KEYS.includes(r.key)).map((r) => (
              <div key={r.key}>
                <dt>{r.label}</dt>
                <dd>
                  {c.facts[r.key].value != null ? (
                    <FactValue fact={c.facts[r.key] as never} compact />
                  ) : (
                    <span className="cg-unknown">未確認。安全に関わるため、明るい時間に現地で確かめてください</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {(() => {
            const unknown = FACT_ROWS.filter((r) => c.facts[r.key].value == null && !SAFETY_KEYS.includes(r.key)).map((r) => r.label);
            return unknown.length ? <p className="cg-unknown-list">まだ確かめていないこと：{unknown.join("・")}</p> : null;
          })()}
        </section>

        {c.cautions.length ? (
          <section className="cg-section" aria-labelledby="cautions">
            <p className="eyebrow">気をつけたいこと</p>
            <h2 className="cg-h2" id="cautions">
              夏・夜・安全のために
            </h2>
            <ul role="list" className="cg-list cg-list--caution">
              {c.cautions.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {c.nearby.length ? (
          <section className="cg-section" aria-labelledby="nearby">
            <p className="eyebrow">寄り道</p>
            <h2 className="cg-h2" id="nearby">
              周辺の立ち寄りスポット
            </h2>
            <p className="cg-nearby">{c.nearby.join("　/　")}</p>
          </section>
        ) : null}

        <section className="cg-section" aria-labelledby="report">
          <p className="eyebrow">実走レポート</p>
          <h2 className="cg-h2" id="report">
            {c.runReport?.mode === "walk" ? "歩いた記録" : c.runReport?.mode === "went" ? "通った記録" : "走った感想"}
          </h2>
          {c.runReport ? (
            <div className="voice voice--worn">
              <p className="voice__label">
                {c.runReport.date ? `${formatDate(c.runReport.date)}に` : "運営者が"}
                {c.runReport.mode === "walk" ? "歩きました" : c.runReport.mode === "went" ? "通った道です" : "走りました"}
              </p>
              <p>{c.runReport.text}</p>
              <RecordDetails r={c.runReport} />
            </div>
          ) : (
            <p className="muted">運営者はまだこのコースを走っていません。走ったら、ここに書きます。</p>
          )}
        </section>

        {related.length ? (
          <section className="cg-section" aria-labelledby="read">
            <p className="eyebrow">あわせて読みたい</p>
            <ul role="list" className="reads" id="read">
              {related.map((a) => (
                <li key={a!.slug}>
                  <Link href={`/articles/${a!.slug}`} className="read">
                    <span className="read__title">{a!.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {c.sources.length ? (
          <section className="sources" aria-labelledby="sources-title">
            <h2 className="sources__title" id="sources-title">
              情報源と確認日
            </h2>
            <ol>
              {c.sources.map((s) => (
                <li key={s.title}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                  {s.publisher ? `（${s.publisher}）` : null}
                  {s.checkedAt ? <span className="sources__date">{formatDate(s.checkedAt)}確認</span> : null}
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>

      <section className="wrap cg-others" aria-labelledby="others">
        <p className="eyebrow" id="others">
          ほかのコース
        </p>
        <ul role="list" className="reads">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={`/courses/${o.slug}`} className="read">
                <span className="read__cat">{o.area}</span>
                <span className="read__title">{o.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <JsonLd data={placeJsonLd({ name: c.name, description: c.description, path: `/courses/${c.slug}`, photo: c.photo })} />
    </article>
  );
}

/** 実走の記録：登録された項目だけを出す（空欄や「未確認」を並べない） */
function RecordDetails({ r }: { r: NonNullable<Course["runReport"]> }) {
  const shoe = r.shoes ? getShoe(r.shoes) : undefined;
  const rows: [string, React.ReactNode][] = [];
  if (r.distanceKm) rows.push(["記録の距離", `${r.distanceKm}km`]);
  if (r.duration) rows.push(["かかった時間", r.duration]);
  if (r.device) rows.push(["記録", r.device]);
  if (shoe) rows.push(["履いたシューズ", <Link key="s" href={`/shoes/${shoe.slug}`}>{shoe.series}</Link>]);
  else if (r.shoes) rows.push(["履いたシューズ", r.shoes]);
  if (r.season) rows.push(["おすすめの季節・時間帯（感想）", r.season]);
  if (r.shortcuts?.length) rows.push(["短くするなら", r.shortcuts.join("／")]);
  if (r.after?.length) rows.push(["走ったあとに", r.after.join("／")]);
  return (
    <>
      {rows.length ? (
        <dl className="cg-record">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {r.photos?.length ? (
        <div className="cg-record__photos">
          {r.photos.map((id) => (
            <Photo key={id} id={id} ratio="4/3" sizes="(min-width: 960px) 40vw, 100vw" />
          ))}
        </div>
      ) : null}
      {r.essay ? <div className="cg-record__essay">{r.essay.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}</div> : null}
    </>
  );
}
