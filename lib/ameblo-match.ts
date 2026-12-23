import { curated, purposeKeywords, shoeExcludes, shoeKeywords } from "../content/ameblo-links.ts";
import type { ShoePurposeId } from "./types.ts";

export type LinkedEntry = { title: string; url: string; date: string; image?: string; shoes: string[]; purposes: ShoePurposeId[] };

const has = (title: string, words: string[]) => {
  const t = title.normalize("NFKC").toLowerCase();
  return words.some((w) => {
    const k = w.normalize("NFKC").toLowerCase();
    // 数字だけの型番（1080 など）は、前後が数字でないときだけ一致
    return /^\d+$/.test(k) ? new RegExp(`(^|\\D)${k}(\\D|$)`).test(t) : t.includes(k);
  });
};

/** アメブロ記事に、関係するシューズと用途のしるしを付ける（純粋関数） */
export function linkEntries(entries: { title: string; url: string; date: string; image?: string }[]): LinkedEntry[] {
  const auto = entries.map((e) => ({
    ...e,
    shoes: Object.entries(shoeKeywords)
      .filter(([s, w]) => has(e.title, w) && !has(e.title, shoeExcludes[s] ?? []))
      .map(([s]) => s),
    purposes: (Object.entries(purposeKeywords) as [ShoePurposeId, string[]][]).filter(([, w]) => has(e.title, w)).map(([p]) => p),
  }));
  const extra = curated
    .filter((c) => !auto.some((a) => a.url === c.url))
    .map((c) => ({ ...c, shoes: c.shoes ?? [], purposes: c.purposes ?? [] }));
  return [...auto, ...extra];
}

/** 診断の結果に添える記事：候補のシューズに直接関係する記事 → 用途が合う記事、の順に最大n件 */
export function pickForResult(linked: LinkedEntry[], shoeSlugs: string[], purpose: ShoePurposeId, n = 3): LinkedEntry[] {
  // 候補の順位が高いシューズの記事を先に
  const rank = (e: LinkedEntry) => Math.min(...e.shoes.map((s) => shoeSlugs.indexOf(s)).filter((i) => i >= 0));
  const direct = linked.filter((e) => e.shoes.some((s) => shoeSlugs.includes(s))).sort((a, b) => rank(a) - rank(b));
  const byPurpose = linked.filter((e) => !direct.includes(e) && e.purposes.includes(purpose));
  return [...direct, ...byPurpose].slice(0, n);
}

/** 価格・値下げを伝える記事か（タイトルで判断） */
// 価格を伝える記事。「◯◯が11,400円｜…」のように金額だけを書いた題名も含める（古い価格を、いまの価格のように見せないため）
export const isDealTitle = (title: string) => /OFF|半額|円[!！]|値下げ|お買い得|実質|セール|SALE|\d{1,3}(?:,\d{3})+円|\d{4,}円/i.test(title.normalize("NFKC"));

/**
 * 古いセール記事か。価格は変わるので、価格を伝える記事は一定の日数を過ぎたら出さない
 * （レビューや比較の記事は、古くても出す）
 */
export function isStaleDeal(e: { title: string; date: string }, today: string, days = 45): boolean {
  if (!isDealTitle(e.title)) return false;
  return (Date.parse(today) - Date.parse(e.date)) / 86400000 > days;
}

/** シューズに関係する記事：多くのシューズに触れる記事 → 新しい記事、の順。古いセール記事は除く */
export function relatedFor(linked: LinkedEntry[], slugs: string[], today: string, n = 4): LinkedEntry[] {
  const score = (e: LinkedEntry) => e.shoes.filter((s) => slugs.includes(s)).length;
  return linked
    .filter((e) => score(e) > 0 && !isStaleDeal(e, today))
    .sort((a, b) => score(b) - score(a) || b.date.localeCompare(a.date))
    .slice(0, n);
}

/** 新しい値下がり記事（セールのページ用） */
export function recentDeals(linked: LinkedEntry[], today: string, n = 6, days = 30): LinkedEntry[] {
  return linked.filter((e) => isDealTitle(e.title) && !isStaleDeal(e, today, days) && isRecommendableDeal(e)).slice(0, n);
}

/* ---------------------------------------------------------------- 世代と記事の種類（第3フェーズ） */

export type EntryKind = "sale" | "compare" | "review" | "other";
export const ENTRY_KIND_LABEL: Record<EntryKind, string> = { sale: "セール・価格", compare: "比較", review: "レビュー", other: "記事" };

/** 記事の種類をタイトルから。セール（価格）→ 比較 → レビュー の順に判定 */
export function entryKind(title: string): EntryKind {
  const t = title.normalize("NFKC");
  if (isDealTitle(t)) return "sale";
  if (/比較|違い|くらべ|vs|VS|どっち|どちら/.test(t)) return "compare";
  if (/レビュー|履いて|感想|インプレ|km走|走ってみ|履き心地/.test(t)) return "review";
  return "other";
}

/**
 * タイトルの中の世代番号（例：「ゲルニンバス28」「1080 v15」「Pegasus 42」）。
 * シリーズの言葉の直後に数字があるときだけ読む。読めなければ null（シリーズ単位の記事として扱う）
 */
export function generationIn(title: string, slug: string): number | null {
  const t = title.normalize("NFKC");
  for (const w of shoeKeywords[slug] ?? []) {
    const k = w.normalize("NFKC").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = t.match(new RegExp(`${k}\\s*[-‐]?\\s*v?\\s*(\\d{1,2})(?!\\d)`, "i"));
    if (m) return Number(m[1]);
  }
  return null;
}

/**
 * ニューバランスのセール記事は、メンズ標準幅（D）と明記されたものだけを購入の推薦として出す。
 * 2E・4E・幅広・幅の記載なしは、セールとしては出さない（モデルの研究資料としての掲載とは別）。
 */
export function isRecommendableDeal(e: { title: string; shoes?: string[] }): boolean {
  const t = e.title.normalize("NFKC");
  if (!isDealTitle(t)) return true;
  const nb = (e.shoes ?? []).some((s) => s.startsWith("nb-")) || /ニューバランス|New Balance|\bNB\b/i.test(t);
  if (!nb) return true;
  if (/2E|4E|幅広|ワイド|wide/i.test(t)) return false;
  return /標準幅|D幅|\(D\)|【D】|\bD\b/.test(t);
}

export type ShoeEntryGroups = { latest: LinkedEntry[]; review: LinkedEntry[]; compare: LinkedEntry[]; sale: LinkedEntry[] };

/**
 * モデルのページに出すアメブロ記事を、種類ごとに分ける。
 * - 世代がタイトルに書かれていれば、その世代として扱う（別世代の記事を、いまのモデルの記事として見せない）
 * - セールは45日以内、かつ購入推薦の条件（NB は D 幅）を満たすものだけ
 */
export function groupForShoe(linked: LinkedEntry[], slug: string, today: string): ShoeEntryGroups & { gen: Map<string, number | null> } {
  const mine = linked.filter((e) => e.shoes.includes(slug)).sort((a, b) => b.date.localeCompare(a.date));
  const gen = new Map(mine.map((e) => [e.url, generationIn(e.title, slug)]));
  const sale = mine.filter((e) => entryKind(e.title) === "sale" && !isStaleDeal(e, today) && isRecommendableDeal(e)).slice(0, 3);
  const review = mine.filter((e) => entryKind(e.title) === "review").slice(0, 4);
  const compare = mine.filter((e) => entryKind(e.title) === "compare").slice(0, 4);
  const latest = mine.filter((e) => entryKind(e.title) !== "sale" || (!isStaleDeal(e, today) && isRecommendableDeal(e))).slice(0, 3);
  return { latest, review, compare, sale, gen };
}
