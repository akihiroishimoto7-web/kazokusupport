import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FactValue } from "@/components/FactValue";
import { Badge } from "@/components/Badge";
import { Photo } from "@/components/Photo";
import { ShopLinks } from "@/components/ShopLinks";
import { JsonLd } from "@/components/JsonLd";
import { Arrow } from "@/components/Arrow";
import { getBrand, getPurpose } from "@/content/brands";
import { getShoe, publicShoes } from "@/content/shoes";
import { formatDate, formatYen } from "@/lib/format";
import { articleJsonLd, buildMetadata } from "@/lib/seo";
import { getAmebloEntries } from "@/lib/ameblo";
import { generationIn, groupForShoe, linkEntries, type LinkedEntry } from "@/lib/ameblo-match";
import { parseWeight, TRAIT_LABEL } from "@/lib/shoe-profile";
import { roadTestFor, type RoadTest } from "@/content/road-tests";
import { getCourse } from "@/content/courses";
import { amebloUrl, social } from "@/content/social";
import type { Rating, Shoe } from "@/lib/types";
import { currentModel, hasVerifiedSpecs, isIndexableShoe, isOffStore, offStoreText, previousModels, priceHistory, usesNonOfficial } from "@/lib/shoe-db";
import { PriceHistory, PreviousModels } from "@/components/ShoeModelData";
import { comparablePairs, pairSlug } from "@/lib/shoe-pairs";
import { generationPairs, modelPairSlug } from "@/lib/model-pairs";
import { allModels } from "@/lib/shoe-db";

type Params = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const revalidate = 3600;
export const generateStaticParams = () => publicShoes().map((s) => ({ slug: s.slug }));

const fullName = (s: Shoe) => `${getBrand(s.brand).name} ${s.model ?? s.series}`;

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const s = getShoe(slug);
  if (!s || s.status === "draft") return {};
  return buildMetadata({
    title:
      s.status === "review"
        ? `${fullName(s)} レビュー`
        : hasVerifiedSpecs(s)
          ? // 検索結果で切れないよう、長い名前のときは「と向いている人」を省く
            `${fullName(s)}の重量・ドロップ・価格${fullName(s).length > 22 ? "" : "と向いている人"}`
          : `${getBrand(s.brand).name} ${s.series}シリーズの特徴${`${getBrand(s.brand).name} ${s.series}`.length > 22 ? "" : "と向いている人"}`,
    description: `${s.catch}。${s.positioning}`,
    path: `/shoes/${s.slug}`,
    photo: s.photo,
    // スペック未確認の概要ページは検索エンジンに登録しない（公式仕様を確認できたページは登録）
    noindex: !isIndexableShoe(s),
  });
}

const RATING_LABEL = {
  cushion: "クッション性",
  stability: "安定性",
  response: "反発性",
  fit: "フィット感",
} as const;

const SECTIONS = [
  ["s01", "このシューズを一言で"],
  ["s02", "向いている人"],
  ["s03", "向かない人"],
  ["s04", "基本スペック"],
  ["s05", "クッション・反発・安定性の特徴"],
  ["s06", "得意な練習"],
  ["s07", "前作との違い"],
  ["s08", "他社の競合モデル"],
  ["s09", "購入前の注意点"],
  ["s10", "実際に履いて走った感想"],
  ["s11", "関連するアメブロ記事"],
  ["s12", "情報源と最終確認日"],
] as const;

function SectionHead({ n, id }: { n: number; id: string }) {
  return (
    <h2 id={id} className="lab-head">
      <span className="lab-no" aria-hidden="true">
        {String(n).padStart(2, "0")}
      </span>
      {SECTIONS[n - 1]![1]}
    </h2>
  );
}

const hostOf = (u?: string) => {
  try {
    return u ? new URL(u).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
};

/** 情報の出どころを「メーカー公式」「メーカーの発表」「販売店・メディア」に分ける */
function sourceKind(url: string | undefined, official: string, type?: string): string {
  if (type === "retailer" || type === "media") return "販売店・メディア";
  const h = hostOf(url);
  const o = hostOf(official).split(".").slice(-2).join(".");
  if (!h) return "編集部";
  if (h === "prtimes.jp") return "メーカーの発表";
  if (o && h.endsWith(o)) return "メーカー公式";
  if (type === "official") return "メーカー公式";
  return "販売店・メディア";
}

const BUY_AGAIN = {
  yes: "また買いたい",
  no: "次は別のシューズにする",
  undecided: "まだ決めていない",
} as const;

function RoadTestView({ r }: { r: RoadTest }) {
  return (
    <div className="road-test">
      <p className="road-test__label">ROAD TESTED｜実走レビュー</p>
      <p className="road-test__meta">
        {r.model}・{r.size}
        {r.width ? `（${r.width}）` : null}・{formatDate(r.since)}から約
        {r.distanceKm}km
        {r.pace ? `・${r.pace}` : null}
        {r.weather ? `・${r.weather}` : null}
      </p>
      <p>{r.firstImpression}</p>
      {r.longRunImpression ? <p>{r.longRunImpression}</p> : null}
      {r.milestones.length ? (
        <ol className="road-test__miles">
          {r.milestones.map((m) => (
            <li key={m.km}>
              <span className="road-test__km">{m.km === 0 ? "購入直後" : `${m.km}km`}</span>
              {m.note}
            </li>
          ))}
        </ol>
      ) : null}
      <div className="two-voices">
        <div className="voice">
          <p className="voice__label">よかったところ</p>
          <ul>
            {r.likes.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="voice">
          <p className="voice__label">気になったところ</p>
          <ul>
            {r.concerns.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
      {r.courses?.length ? (
        <p className="spec-help">
          走った道：
          {r.courses.map((c, i) => {
            const course = getCourse(c);
            return course ? (
              <span key={c}>
                {i ? "・" : null}
                <Link href={`/courses/${c}`}>{course.name}</Link>
              </span>
            ) : null;
          })}
        </p>
      ) : null}
      {r.buyAgain ? <p className="spec-help">もう一度買うか：{BUY_AGAIN[r.buyAgain]}</p> : null}
      <p className="spec-help">更新 {formatDate(r.updatedAt)}。運営者本人の記録です。</p>
    </div>
  );
}

function RatingRow({ label, r }: { label: string; r: Rating }) {
  return (
    <div className="rating">
      <dt>{label}</dt>
      <dd>
        {r.score ? (
          <>
            <span className="rating__bar" role="img" aria-label={`5段階中${r.score}`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={n <= r.score! ? "on" : ""} />
              ))}
            </span>
            <span className="rating__basis">{r.basis === "worn" ? "実際に履いた評価" : "調査にもとづく評価"}</span>
          </>
        ) : (
          <span className="rating__none">未評価</span>
        )}
      </dd>
    </div>
  );
}

export default async function ShoePage({ params }: Params) {
  const { slug } = await params;
  const shoe = getShoe(slug);
  if (!shoe || shoe.status === "draft") notFound();
  const brand = getBrand(shoe.brand);
  const similar = shoe.similar.map(getShoe).filter((s): s is Shoe => Boolean(s && s.status !== "draft"));
  const isOutline = shoe.status === "outline";
  const name = shoe.model ?? shoe.series;
  const pairs = comparablePairs(publicShoes(), isIndexableShoe).filter(([a, b]) => a.slug === shoe.slug || b.slug === shoe.slug);
  const genPair = generationPairs(allModels()).find((p) => p.newer.series === shoe.slug) ?? null;
  const current = currentModel(shoe.slug);
  const previous = previousModels(shoe.slug);
  // 仕様がすべて現行モデルの公式ページ（同じ出典）なら、出典は表の下に1回だけ出す
  const unrated = (Object.keys(RATING_LABEL) as (keyof typeof RATING_LABEL)[]).every((k) => !shoe.ratings[k].score);
  const specCompact = Boolean(
    current && Object.values(shoe.specs).every((f) => f.value == null || f.source?.url === (isOffStore(current) ? undefined : current.officialUrl)),
  );
  const blog = groupForShoe(linkEntries(await getAmebloEntries(2000)), shoe.slug, new Date().toISOString().slice(0, 10));
  const shown = new Set<string>();
  const blogGroups = (
    [
      ["セール・価格", blog.sale],
      ["レビュー", blog.review],
      ["比較", blog.compare],
      ["新しい記事", blog.latest],
    ] as [string, LinkedEntry[]][]
  )
    .map(([label, list]) => [label, list.filter((e) => !shown.has(e.url) && shown.add(e.url))] as [string, LinkedEntry[]])
    .filter(([, list]) => list.length);
  const firstBlog = blogGroups[0]?.[1][0] ?? null;
  const currentGen = current ? generationIn(current.name, shoe.slug) : null;
  const roadTest = roadTestFor(shoe.slug);
  const rivals = similar.filter((s) => s.brand !== shoe.brand);
  const sameBrand = similar.filter((s) => s.brand === shoe.brand);
  const sourceRows = [
    ...shoe.sources.map((s) => ({
      ...s,
      // 公式ストアで買えないモデルの公式ページは、リンクを外した記録として残る（modelSource）。分類はもとのページで判断する
      kind: sourceKind(
        s.url ?? (current && s.title.startsWith(current.pageTitle) ? current.officialUrl : undefined),
        brand.officialUrl,
        current && !s.url && s.title.startsWith(current.pageTitle) && usesNonOfficial(current) ? "retailer" : undefined,
      ),
    })),
    // 現行モデルの公式ページが出典にないときだけ足す。公式ストアで買えない（ページがない・ストア休止中）ときは、消えたページへリンクしない
    ...(current && !isOffStore(current) && !shoe.sources.some((s) => s.url === current.officialUrl)
      ? [
          {
            title: current.pageTitle,
            url: current.officialUrl,
            checkedAt: current.checkedAt,
            kind: sourceKind(current.officialUrl, brand.officialUrl, usesNonOfficial(current) ? "retailer" : "official"),
          },
        ]
      : []),
  ];

  return (
    <article className="shoe">
      <div className="wrap">
        <Breadcrumbs
          items={[
            { name: "ランニングシューズ研究所", path: "/shoes" },
            { name: brand.name, path: `/shoes/brand/${brand.id}` },
            { name, path: `/shoes/${shoe.slug}` },
          ]}
        />
      </div>

      <header className="shoe__head wrap">
        <div className="shoe__title-block">
          <p className="shoe__brand">
            <Link href={`/shoes/brand/${brand.id}`} className="latin">
              {brand.name}
            </Link>
            <span>{brand.nameJa}</span>
          </p>
          <h1 className="shoe__name latin">
            {name}
            {shoe.model ? null : <span className="shoe__series-note">シリーズ</span>}
          </h1>
          <p className="shoe__catch serif">{shoe.catch}</p>
          <p className="shoe__status">
            {isOutline ? (
              <Badge tone="planned">
                {shoe.model && shoe.checkedAt
                  ? current && usesNonOfficial(current)
                    ? "販売店・メディアの情報を確認"
                    : "公式情報の一部を確認"
                  : "シリーズ概要・スペック調査中"}
              </Badge>
            ) : (
              <Badge tone="verified">レビュー</Badge>
            )}
            <span>更新 {formatDate(shoe.updatedAt)}</span>
          </p>
        </div>
        {/* 商品写真が登録されるまでは、名前を繰り返すだけの代替面は出さない */}
        <Photo id={shoe.photo} ratio="4/3" sizes="(min-width: 960px) 45vw, 100vw" priority className="shoe__photo" />
      </header>

      <div className="wrap shoe__grid">
        <div className="shoe__main">
          {isOutline ? (
            <aside className="state-note">
              <p>
                {shoe.model && shoe.checkedAt
                  ? current && usesNonOfficial(current)
                    ? `メーカー公式で確認できなかった数値は、運営者が信頼できると判断した販売店・ランニングメディアの記載で補っています（${formatDate(shoe.checkedAt)}確認）。どの数値がどこの記載かは、各項目の出典に書いています。実際に履いた感想は、履いてから書きます。`
                    : `メーカー公式サイトで確認できた情報を中心にまとめています（${formatDate(shoe.checkedAt)}確認）。「要確認」の数値は、公式ページで改めて確認してください。実際に履いた感想は、履いてから書きます。`
                  : "このページは、シリーズの位置づけと、向いている人・向いていない人をまとめた段階です。現行モデルの価格・重量・厚さなどは、メーカー公式で確認できしだい掲載します。実際に履いた感想は、履いてから書きます。"}
              </p>
            </aside>
          ) : null}

          <nav className="shoe-toc" aria-label="このページの目次">
            <ol>
              {SECTIONS.map(([id, label], i) => (
                <li key={id}>
                  <a href={`#${id}`}>
                    <span className="shoe-toc__no">{String(i + 1).padStart(2, "0")}</span>
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <section className="shoe__section" aria-labelledby="s01">
            <SectionHead n={1} id="s01" />
            <p className="shoe__lead">{shoe.positioning}</p>
          </section>

          <section className="shoe__section shoe__fit shoe__fit--one" aria-labelledby="s02">
            <SectionHead n={2} id="s02" />
            <div className="fit-col fit-col--yes">
              <ul>
                {shoe.recommendFor.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="shoe__section" aria-labelledby="s03">
            <SectionHead n={3} id="s03" />
            <div className="fit-col fit-col--no">
              <ul>
                {shoe.notFor.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="not-buy shoe__sub">
              <h3 id="not-buy">買わなくてもいい理由</h3>
              <ul>
                {shoe.reasonsNotToBuy.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="shoe__section" aria-labelledby="s04">
            <SectionHead n={4} id="s04" />
            <dl className="spec-table">
              <div>
                <dt>日本国内の公式価格（税込）</dt>
                <dd>
                  <FactValue fact={shoe.specs.priceJpy} format={formatYen} compact={specCompact} disclose />
                </dd>
              </div>
              <div>
                <dt>重量</dt>
                <dd>
                  <FactValue compact={specCompact} disclose fact={shoe.specs.weightG} format={(v) => parseWeight(v, shoe.specs.weightG.size).label} />
                </dd>
              </div>
              <div>
                <dt>ヒールの厚さ</dt>
                <dd>
                  <FactValue fact={shoe.specs.stackHeelMm} format={(v) => `${v}mm`} compact={specCompact} disclose />
                </dd>
              </div>
              <div>
                <dt>フォアフットの厚さ</dt>
                <dd>
                  <FactValue fact={shoe.specs.stackForefootMm} format={(v) => `${v}mm`} compact={specCompact} disclose />
                </dd>
              </div>
              <div>
                <dt>ドロップ</dt>
                <dd>
                  <FactValue fact={shoe.specs.dropMm} format={(v) => `${v}mm`} compact={specCompact} disclose />
                </dd>
              </div>
            </dl>
            {specCompact && current ? (
              <div className="spec-source">
                <p>
                  出典：
                  {isOffStore(current) ? (
                    <>
                      {current.pageTitle}（{formatDate(current.checkedAt)}
                      確認）。{offStoreText(current)}。仕様と価格は、
                      {current.officialListing!.status === "closed" ? "ストアが開いていたとき" : "ページがあったとき"}の記録です。
                    </>
                  ) : (
                    <>
                      <a href={current.officialUrl} target="_blank" rel="noopener noreferrer">
                        {current.pageTitle}
                      </a>
                      （{formatDate(current.checkedAt)}
                      確認）。価格は公式オンラインストアの通常価格（税込）で、セール時は変わります。
                    </>
                  )}
                  「未確認」は公式ページに記載が見つからなかった項目です。
                </p>
                <details>
                  <summary>{usesNonOfficial(current) ? "出典の記載（原文）" : "公式ページの記載（原文）"}</summary>
                  <ul>
                    {Object.entries(current.specs).map(([k, v]) => (
                      <li key={k}>「{v.evidence}」</li>
                    ))}
                  </ul>
                </details>
              </div>
            ) : null}
            <p className="spec-help">
              重量は、メーカーが計測したサイズ・性別の値です。サイズが違うと重さも変わるため、ほかのシューズとくらべるときは計測サイズをそろえて見てください。厚さやドロップの意味は
              <Link href="/articles/shoes-glossary">「シューズの言葉」</Link>
              で解説しています。
            </p>
            {current ? <PriceHistory model={current} history={priceHistory(current.id)} sub /> : null}
          </section>

          <section className="shoe__section" aria-labelledby="s05">
            <SectionHead n={5} id="s05" />
            {shoe.traits.length ? (
              <>
                <ul role="list" className="trait-chips">
                  {shoe.traits.map((t) => (
                    <li key={t}>{TRAIT_LABEL[t]}</li>
                  ))}
                </ul>
                <p className="spec-help">
                  これは、メーカーの製品分類と公式の説明をもとにした、編集部の分類です。クッションや反発の強さを数値で測ったものではありません。
                </p>
              </>
            ) : null}
            {unrated ? (
              <p className="muted">
                クッション性・反発性・安定性の点数はつけていません。点数は、実際に履くか、十分に調べられるまでつけません。つけるときは、履いたものか、調べたものかを書き添えます。
              </p>
            ) : (
              <dl className="ratings">
                {(Object.keys(RATING_LABEL) as (keyof typeof RATING_LABEL)[]).map((k) => (
                  <RatingRow key={k} label={RATING_LABEL[k]} r={shoe.ratings[k]} />
                ))}
              </dl>
            )}
          </section>

          <section className="shoe__section" aria-labelledby="s06">
            <SectionHead n={6} id="s06" />
            <ul>
              {shoe.bestFor.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <p className="spec-help">
              分類：
              {shoe.purposes.map((p, i) => (
                <span key={p}>
                  {i ? "・" : null}
                  <Link href={`/shoes/purpose/${p}`}>{getPurpose(p).title}</Link>
                </span>
              ))}
            </p>
          </section>

          <section className="shoe__section" aria-labelledby="s07">
            <SectionHead n={7} id="s07" />
            {current?.changes?.length ? (
              <>
                <p className="spec-help" style={{ marginTop: 0 }}>
                  {current.name}
                  で変わったところ。メーカーなどの記載を、言い換えずに引用しています。
                </p>
                <ul className="quote-list">
                  {current.changes.map((c) => (
                    <li key={c.text}>
                      <q>{c.text}</q>
                      <span className="quote-list__src">
                        <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer">
                          {sourceKind(c.sourceUrl, brand.officialUrl, c.sourceType)}
                        </a>
                        （{formatDate(c.checkedAt)}確認）
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted">前作からの変更点は、出典つきで確認できていません。確認できしだい、ここに書きます。</p>
            )}
            {previous.length ? <PreviousModels current={current} previous={previous} brandName={brand.name} sub /> : null}
            {genPair ? (
              <p className="shoe__more">
                <Link href={`/shoes/models/${modelPairSlug(genPair.newer, genPair.older)}`}>
                  <span className="latin">{genPair.older.name}</span> と <span className="latin">{genPair.newer.name}</span> をくわしくくらべる <Arrow />
                </Link>
              </p>
            ) : null}
          </section>

          <section className="shoe__section" aria-labelledby="s08">
            <SectionHead n={8} id="s08" />
            {rivals.length ? (
              <div className="table-wrap table-wrap--stack" tabIndex={0}>
                <table className="compare">
                  <thead>
                    <tr>
                      <th scope="col">シューズ</th>
                      <th scope="col">ひとことで</th>
                      <th scope="col">価格</th>
                      <th scope="col">重量</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[shoe, ...rivals].map((s) => (
                      <tr key={s.slug} className={s.slug === shoe.slug ? "is-current" : undefined}>
                        <th scope="row">
                          {s.slug === shoe.slug ? (
                            <span className="latin">{fullName(s)}</span>
                          ) : (
                            <Link href={`/shoes/${s.slug}`} className="latin">
                              {fullName(s)}
                            </Link>
                          )}
                        </th>
                        <td className="compare__catch">{s.catch}</td>
                        <td data-label="価格">{s.specs.priceJpy.value ? formatYen(s.specs.priceJpy.value) : <span className="muted">未確認</span>}</td>
                        <td data-label="重量">
                          {s.specs.weightG.value ? parseWeight(s.specs.weightG.value, s.specs.weightG.size).label : <span className="muted">未確認</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted">ほかのメーカーの近いモデルは、まだ整理できていません。</p>
            )}
            {sameBrand.length ? (
              <p className="spec-help">
                同じメーカーの近いモデル：
                {sameBrand.map((s, i) => (
                  <span key={s.slug}>
                    {i ? "・" : null}
                    <Link href={`/shoes/${s.slug}`} className="latin">
                      {s.model ?? s.series}
                    </Link>
                  </span>
                ))}
              </p>
            ) : null}
            {pairs.length ? (
              <ul role="list" className="pair-links">
                {pairs.map(([a, b]) => {
                  const other = a.slug === shoe.slug ? b : a;
                  return (
                    <li key={other.slug}>
                      <Link href={`/shoes/compare/${pairSlug(a.slug, b.slug)}`}>
                        <span className="latin">{name}</span> と <span className="latin">{fullName(other)}</span> の違い
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <p className="shoe__more">
              <Link href={`/shoes/next?from=${shoe.slug}`}>
                {name}から、次の一足を探す <Arrow />
              </Link>
            </p>
          </section>

          <section className="shoe__section" aria-labelledby="s09">
            <SectionHead n={9} id="s09" />
            <ul>
              {(shoe.cautions.length
                ? shoe.cautions
                : [
                    "同じシリーズでも、世代が変わると履き心地が大きく変わることがあります。",
                    "サイズ感はメーカーやモデルで異なります。可能なら試し履きをしてから選んでください。",
                  ]
              ).map((t) => (
                <li key={t}>{t}</li>
              ))}
              {current && isOffStore(current) ? (
                <li>
                  {offStoreText(current)}。販売店の在庫とサイズを確かめてください。
                </li>
              ) : null}
            </ul>
          </section>

          <section className={`shoe__section${roadTest || shoe.worn || shoe.research ? "" : " shoe__quiet"}`} aria-labelledby="s10">
            <SectionHead n={10} id="s10" />
            {roadTest ? (
              <RoadTestView r={roadTest} />
            ) : shoe.worn || shoe.research ? (
              <div className="two-voices">
                <div className="voice voice--worn">
                  <p className="voice__label">運営者が実際に履いた感想</p>
                  {shoe.worn ? (
                    <>
                      <p>{shoe.worn.summary}</p>
                      <p className="voice__meta">
                        {shoe.worn.period ? `期間：${shoe.worn.period}　` : null}
                        {shoe.worn.distanceKm ? `走行距離：約${shoe.worn.distanceKm}km　` : null}
                        {shoe.worn.size ? `サイズ：${shoe.worn.size}` : null}
                      </p>
                    </>
                  ) : (
                    <p className="voice__empty">まだ履いていません。履いたら、ここに書きます。</p>
                  )}
                </div>
                <div className="voice voice--research">
                  <p className="voice__label">第三者のレビュー・公式情報を調べたこと</p>
                  {shoe.research ? <p>{shoe.research.summary}</p> : <p className="voice__empty">調査中です。</p>}
                </div>
              </div>
            ) : (
              <p>まだ履いていません。履いて走ったら、距離ごとの印象をここに書きます。ほかの人の感想を、運営者の感想のように書くことはしません。</p>
            )}
          </section>

          <section className="shoe__section" aria-labelledby="s11">
            <SectionHead n={11} id="s11" />
            {blogGroups.length ? (
              <>
                <p className="spec-help" style={{ marginTop: 0 }}>
                  運営者のアメブロ「{social.ameblo.title}
                  」の記事です。広告（Ameba Pick）を含む記事があります。価格を伝える記事は、45日を過ぎたら出しません。
                  {shoe.model ? "記事のモデル名（世代）を確かめてから読んでください。" : null}
                </p>
                {blogGroups.map(([label, list]) => (
                  <div key={label} className="shoe__sub">
                    <h3>{label}</h3>
                    <ul role="list" className="ameblo__list">
                      {list.map((e) => {
                        const g = blog.gen.get(e.url);
                        return (
                          <li key={e.url}>
                            <a href={e.url} target="_blank" rel="noopener noreferrer" className="ameblo__item" data-placement="shoe-related">
                              <span className="ameblo__body">
                                <time className="ameblo__date" dateTime={e.date}>
                                  {formatDate(e.date)}
                                  {g != null ? <span className="gen-tag">{g === currentGen ? "現行モデル" : `第${g}世代`}</span> : null}
                                </time>
                                <span className="ameblo__title">{e.title}</span>
                              </span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </>
            ) : (
              <p className="muted">このシリーズを扱ったアメブロの記事は、まだ見つかっていません。</p>
            )}
          </section>

          <section className="shoe__section" aria-labelledby="s12">
            <SectionHead n={12} id="s12" />
            <p className="spec-help" style={{ marginTop: 0 }}>
              情報の出どころを、メーカー公式・販売店やメディア（第三者）・運営者の実走の三つに分けて示します。
            </p>
            {sourceRows.length ? (
              <ol>
                {sourceRows.map((s) => (
                  <li key={s.title + (s.url ?? "")}>
                    <span className="src-kind">{s.kind}</span>
                    {s.url ? (
                      <a href={s.url} target="_blank" rel="noopener noreferrer">
                        {s.title}
                      </a>
                    ) : (
                      s.title
                    )}
                    {s.checkedAt ? `（${formatDate(s.checkedAt)}確認）` : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">
                出典つきで確認した情報はまだありません。シリーズの位置づけは、各メーカーの製品分類をもとに編集部が整理したものです。最新の情報は
                <a href={brand.officialUrl} target="_blank" rel="noopener noreferrer">
                  {brand.nameJa}の公式サイト
                </a>
                でご確認ください。
              </p>
            )}
            <p className="muted">
              運営者の実走：
              {roadTest ? `${roadTest.model}を約${roadTest.distanceKm}km（${formatDate(roadTest.updatedAt)}まで）` : shoe.worn ? "あり" : "なし"}
              <br />
              最終確認日：
              {shoe.checkedAt ? formatDate(shoe.checkedAt) : "未確認"}
            </p>
          </section>
        </div>

        <aside className="shoe__aside">
          <div className="shoe__aside-inner">
            <ShopLinks links={shoe.links} subject={`${brand.name} ${shoe.model ?? shoe.series}`} kind="search" />
            {amebloUrl() ? (
              <div className="aside-blog" data-placement="shoe-aside">
                <p className="aside-blog__title">セール情報と、くわしい比較</p>
                <p className="aside-blog__text">
                  値下がりしたモデルや、実際の購入先は、運営者のアメブロ「
                  {social.ameblo.title}」でまとめています（広告を含みます）。
                </p>
                <a href={firstBlog?.url ?? amebloUrl()!} target="_blank" rel="noopener noreferrer" className="m-link">
                  {firstBlog ? "関連する記事を読む" : "アメブロを見る"} <Arrow />
                </a>
              </div>
            ) : null}
            <p className="aside-note">
              最新モデルにこだわらなければ、一つ前の世代が安くなっていることもあります。
              <Link href="/tools/shoe-finder">
                自分に合うタイプを診断する <Arrow />
              </Link>
            </p>
          </div>
        </aside>
      </div>

      {shoe.status === "review" ? (
        <JsonLd
          data={articleJsonLd({
            title: `${fullName(shoe)} レビュー`,
            description: shoe.catch,
            path: `/shoes/${shoe.slug}`,
            publishedAt: shoe.updatedAt,
            updatedAt: shoe.updatedAt,
            photo: shoe.photo,
          })}
        />
      ) : null}
    </article>
  );
}
