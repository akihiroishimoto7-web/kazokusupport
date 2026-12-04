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
export const isDealTitle = (title: string) => /OFF|半額|円[!！]|値下げ|お買い得|実質|セール/i.test(title.normalize("NFKC"));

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
  return linked.filter((e) => isDealTitle(e.title) && !isStaleDeal(e, today, days)).slice(0, n);
}
