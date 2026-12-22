/**
 * コンテンツの整合性チェック
 *   npm run validate
 *
 * AI や人が記事・商品・コースを追加したあと、ビルドの前に実行してください。
 * - 記事の frontmatter の書式
 * - 記事内の @shoe(...) などの参照先が存在するか
 * - 写真IDが存在し、画像ファイルがあるか
 * - 広島以外の写真が、広島のコースに使われていないか
 * - 「確認済み」の値に出典が付いているか
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { photos } from "../content/photos.ts";
import { shoes } from "../content/shoes.ts";
import { brands, shoePurposes } from "../content/brands.ts";
import { gearCategories, gearScenes } from "../content/gear.ts";
import { courses } from "../content/courses.ts";
import { roadTests } from "../content/road-tests.ts";
import { sales } from "../content/sales.ts";
import { isStandardWidthNB } from "../lib/sales.ts";
import { events } from "../content/events.ts";
import { tools } from "../content/tools.ts";
import { categories } from "../content/categories.ts";
import { startQuestions, featuredEssay } from "../content/home.ts";
import { editorialPlan } from "../content/editorial.ts";

const root = path.resolve(import.meta.dirname, "..");
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

/* 写真 */
for (const p of Object.values(photos)) {
  if (!fs.existsSync(path.join(root, "public", p.src))) err(`写真ファイルがありません: ${p.src}（${p.id}）`);
  if (!p.alt) err(`写真 ${p.id} に alt がありません`);
  if (p.credit.kind === "licensed" && (!p.credit.author || !p.credit.license || !p.credit.sourceUrl))
    err(`写真 ${p.id} のクレジットが不完全です`);
}
const photoExists = (id) => !id || Boolean(photos[id]);

/* 記事 */
const dir = path.join(root, "content", "articles");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md" && !f.startsWith("_"));
const articles = new Map();
for (const f of files) {
  const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
  articles.set(f.replace(/\.md$/, ""), { data, content, file: f });
}
const CATS = Object.keys(categories);
for (const [slug, { data, content, file }] of articles) {
  const where = `content/articles/${file}`;
  if (!/^[a-z0-9-]+$/.test(slug)) err(`${where}: ファイル名に使えない文字があります`);
  for (const k of ["title", "description", "category", "publishedAt"]) if (!data[k]) err(`${where}: ${k} がありません`);
  if (data.category && !CATS.includes(data.category)) err(`${where}: category "${data.category}" は存在しません`);
  if (data.status && !["published", "draft"].includes(data.status)) err(`${where}: status は published か draft です`);
  if (data.hero && !photoExists(data.hero)) err(`${where}: hero の写真ID "${data.hero}" がありません`);
  if (data.description && data.description.length > 140) warn(`${where}: description が長めです（${data.description.length}字）`);
  for (const r of data.related ?? []) if (!articles.has(r)) err(`${where}: related の "${r}" がありません`);
  for (const m of content.matchAll(/^@(\w+)\(([a-z0-9-]+)\)\s*$/gm)) {
    const [, kind, ref] = m;
    const ok =
      (kind === "shoe" && shoes.some((s) => s.slug === ref)) ||
      (kind === "gear" && gearCategories.some((g) => g.slug === ref)) ||
      (kind === "course" && courses.some((c) => c.slug === ref)) ||
      (kind === "article" && articles.has(ref)) ||
      (kind === "tool" && tools.some((t) => t.id === ref && t.status === "live"));
    if (!ok) err(`${where}: @${kind}(${ref}) の参照先がありません`);
    if (kind === "article" && articles.get(ref)?.data.status !== "published" && data.status === "published")
      warn(`${where}: @article(${ref}) は下書きのため表示されません`);
  }
  // Instagram では売らない：商品カテゴリー・商品埋め込みのある記事は instagram: true にできない
  const commercial = ["shoes", "gear"].includes(data.category) || /^@(shoe|gear)\(/m.test(content);
  if (commercial && data.channels?.instagram === true) err(`${where}: 商品に関わる記事は Instagram に出せません（channels.instagram を false に）`);
  if (data.channels?.ameblo && !["publish", "link", "none"].includes(data.channels.ameblo)) err(`${where}: channels.ameblo は publish / link / none のいずれかです`);
  const opens = (content.match(/^:::\w+/gm) ?? []).length;
  const closes = (content.match(/^:::\s*$/gm) ?? []).length;
  if (opens !== closes) err(`${where}: ::: の開始と終了の数が合いません`);
}
const published = (slug) => articles.get(slug)?.data.status === "published";

/* シューズ */
const brandIds = brands.map((b) => b.id);
const purposeIds = shoePurposes.map((p) => p.id);
const shoeSlugs = new Set();
for (const s of shoes) {
  const where = `shoes: ${s.slug}`;
  if (shoeSlugs.has(s.slug)) err(`${where}: slug が重複しています`);
  shoeSlugs.add(s.slug);
  if (!brandIds.includes(s.brand)) err(`${where}: brand "${s.brand}" がありません`);
  for (const p of s.purposes) if (!purposeIds.includes(p)) err(`${where}: purpose "${p}" がありません`);
  if (!s.reasonsNotToBuy.length) err(`${where}: 「買わなくてもいい理由」が空です（必須）`);
  if (!photoExists(s.photo)) err(`${where}: 写真ID "${s.photo}" がありません`);
  for (const [k, f] of Object.entries(s.specs)) if (f.verified && !f.source) err(`${where}: specs.${k} が確認済みなのに出典がありません`);
  for (const [k, r] of Object.entries(s.ratings))
    if (r.score !== null && !r.basis) err(`${where}: ratings.${k} に根拠（worn / research）がありません`);
  for (const [k, r] of Object.entries(s.ratings))
    if (r.basis === "worn" && !s.worn) err(`${where}: ratings.${k} が「履いた評価」なのに worn が空です`);
  if (s.status === "review" && !s.checkedAt) err(`${where}: レビュー公開には checkedAt が必要です`);
}
for (const s of shoes) for (const x of s.similar) if (!shoeSlugs.has(x)) err(`shoes: ${s.slug}: similar の "${x}" がありません`);

/* 道具 */
const gearSlugs = new Set(gearCategories.map((g) => g.slug));
for (const g of gearCategories) for (const a of g.relatedArticles) if (!articles.has(a)) err(`gear: ${g.slug}: 記事 "${a}" がありません`);
for (const s of gearScenes) {
  for (const p of s.picks) if (!gearSlugs.has(p.gear)) err(`gearScene: ${s.slug}: 道具 "${p.gear}" がありません`);
  for (const a of s.relatedArticles) if (!articles.has(a)) err(`gearScene: ${s.slug}: 記事 "${a}" がありません`);
}

/* コース */
for (const c of courses) {
  const where = `courses: ${c.slug}`;
  if (c.photo) {
    if (!photos[c.photo]) err(`${where}: 写真ID "${c.photo}" がありません`);
    else if (!photos[c.photo].isHiroshima) err(`${where}: 広島で撮影されていない写真がコースに使われています`);
  }
  if (c.route) {
    if (!fs.existsSync(path.join(root, "public", "gpx", c.route.gpx))) err(`${where}: GPX "${c.route.gpx}" がありません`);
    if (!fs.existsSync(path.join(root, "public", c.route.map.src))) err(`${where}: 地図 "${c.route.map.src}" がありません`);
  }
  if (c.status === "guide" && (!c.itinerary?.legs.length || !c.itinerary.accessMaps.length || !c.sources.length)) err(`${where}: guide には経由地・案内図・出典が必要です`);
  if (c.status === "routed" && !c.route) err(`${where}: routed なのに route がありません`);
  for (const s of c.shoes) if (s.purpose && !purposeIds.includes(s.purpose)) err(`${where}: shoes の用途 "${s.purpose}" がありません`);
  if (c.status === "surveyed" && !c.runReport) warn(`${where}: 走って確認済みなのに runReport が空です`);
  // 実走の記録から作ったルートは、自宅や生活圏が分からないことを確かめてから公開する（docs/ops/course-privacy.md）
  if (c.status === "surveyed" && c.route && !c.route.privacyChecked) err(`${where}: 実走ルートの公開前確認（route.privacyChecked）がありません。docs/ops/course-privacy.md`);
  if (c.story && (c.story.headline.length > 24 || c.story.text.length > 160)) warn(`${where}: story は短く（見出し24字・本文160字まで）`);
  for (const a of c.relatedArticles) if (!articles.has(a)) err(`${where}: 記事 "${a}" がありません`);
}

/* 実走レビュー：登録のあるシューズだけ。履いていないシューズを登録しない */
for (const r of roadTests) {
  const where = `road-tests: ${r.shoe}`;
  if (!shoes.some((s) => s.slug === r.shoe)) err(`${where}: シューズ "${r.shoe}" がありません`);
  if (!r.size) err(`${where}: サイズがありません`);
  if (!r.firstImpression) err(`${where}: 走り始めの印象がありません`);
  for (const c of r.courses ?? []) if (!courses.some((x) => x.slug === c)) err(`${where}: コース "${c}" がありません`);
  for (const ph of r.photos ?? []) if (!photos[ph]) err(`${where}: 写真ID "${ph}" がありません`);
}

/* セール：個別商品は、確認した値がそろっているものだけ。NB メンズは標準幅（D）だけ */
for (const sale of sales) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sale.endsAt)) err(`sales: ${sale.id}: endsAt の形式が違います`);
  for (const i of sale.items ?? []) {
    const where = `sales: ${sale.id}: ${i.model}`;
    const shoe = shoes.find((s) => s.slug === i.shoe);
    if (!shoe) err(`${where}: シューズ "${i.shoe}" がありません`);
    if (!(i.priceJpy > 0 && i.msrpJpy > 0)) err(`${where}: 価格・希望小売価格がありません`);
    if (i.priceJpy > i.msrpJpy) err(`${where}: 販売価格が希望小売価格より高くなっています（ポイントを差し引いていないか確認）`);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(i.checkedAt)) err(`${where}: checkedAt は日時（例：2026-12-20T21:30+09:00）で書いてください`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(i.verifyBy)) err(`${where}: verifyBy（確認期限）がありません`);
    if (!i.source || !i.url) err(`${where}: 出典・販売ページがありません`);
    if (shoe && !isStandardWidthNB(i, shoe.brand)) err(`${where}: New Balance のメンズは標準幅（D）だけを掲載します（幅：${i.width}）`);
  }
}

/* 走る暦：公式ページの原文で裏づけられたものだけ */
{
  const seen = new Set();
  const day = /^\d{4}-\d{2}-\d{2}$/;
  for (const e of events) {
    const where = `events: ${e.id}`;
    if (seen.has(e.id)) err(`${where}: id が重複しています`);
    seen.add(e.id);
    for (const [k, v] of Object.entries({ start: e.start, end: e.end, checkedAt: e.checkedAt, closesOn: e.entry?.closesOn }))
      if (v !== undefined && (!day.test(v) || Number.isNaN(Date.parse(v)))) err(`${where}: ${k} は YYYY-MM-DD で書いてください`);
    if (e.end && e.end < e.start) err(`${where}: end が start より前です`);
    if (e.entry?.closesOn && e.entry.closesOn > e.start) err(`${where}: 申込の締切が開催日より後です`);
    if (!e.sources.length) err(`${where}: 出典がありません`);
    for (const s of e.sources) {
      if (!s.url.startsWith("https://")) err(`${where}: 出典の URL は https で`);
      if (!s.evidence.length) err(`${where}: ${s.name} の evidence（原文の言葉）がありません`);
      if (/47run|sports-shirabe|marathon-kouryaku|runningstreet/.test(s.url)) err(`${where}: まとめサイトは出典にできません`);
    }
    // 日付（年を含む）と締切の日が、根拠の言葉に出てくること
    const ev = e.sources.flatMap((s) => s.evidence).join(" ");
    const has = (iso) => {
      const [y, m, d] = iso.split("-").map(Number);
      return [`${y}年${m}月${d}日`, `${y}/${m}/${d}(`, `令和${y - 2018}年${m}月${d}日`].some((x) => ev.includes(x)) || new RegExp(`\\b${d}(-\\d+)? ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`).test(ev);
    };
    if (!has(e.start)) err(`${where}: 開催日 ${e.start} が evidence にありません`);
    if (e.entry?.closesOn && !has(e.entry.closesOn)) err(`${where}: 締切 ${e.entry.closesOn} が evidence にありません`);
  }
}

/* カテゴリー・トップ */
for (const cat of Object.values(categories)) {
  if (!photoExists(cat.photo)) err(`categories: ${cat.id}: 写真ID "${cat.photo}" がありません`);
  for (const t of cat.topics) if (t.article && !articles.has(t.article)) err(`categories: ${cat.id}: 記事 "${t.article}" がありません`);
}
for (const q of startQuestions) {
  const slug = q.href.replace("/articles/", "");
  if (q.href.startsWith("/articles/") && !published(slug)) warn(`home: 「${q.q}」のリンク先 ${slug} が未公開です（準備中と表示されます）`);
}
if (!published(featuredEssay)) warn(`home: featuredEssay "${featuredEssay}" が未公開です`);

/* 企画台帳：商品に関わる企画は Instagram に出さない */
for (const p of editorialPlan) {
  if (p.commercial && p.instagram !== "none") err(`editorial: 「${p.title}」は商品に関わる企画のため Instagram は "none" にしてください`);
}

for (const w of warnings) console.log(`注意  ${w}`);
for (const e of errors) console.log(`エラー ${e}`);
console.log(
  `\n記事 ${articles.size}本（公開 ${[...articles.values()].filter((a) => a.data.status === "published").length}）／シューズ ${shoes.length}／道具 ${gearCategories.length}／場面 ${gearScenes.length}／コース ${courses.length}／写真 ${Object.keys(photos).length}`,
);
if (errors.length) {
  console.log(`\n${errors.length}件のエラーがあります。`);
  process.exit(1);
}
console.log("問題は見つかりませんでした。");
