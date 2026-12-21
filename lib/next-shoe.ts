import { TRAIT_LABEL, weightDiff, sameScale, type ShoeProfile } from "./shoe-profile.ts";
import type { ShoeTrait } from "./types.ts";

/**
 * 次の一足を、今の一足から
 * ------------------------------------------------------------------
 * 今のシューズを基準に、希望に合う候補を最大5足。すべてルールで決め、理由を表示する。
 * - 数値の希望（軽く・安く）は、同じ条件で確かめた数値があるときだけ順位をつける
 * - 履き心地の希望（柔らかく・反発・安定）は、編集上の分類（メーカーの製品分類にもとづく）で判断し、そう明記する
 * - 比べられるデータがなければ、推測で順位をつけず、足りないデータを伝える
 * - 広告の報酬は使わない（このファイルは報酬のデータを持たない）
 */

export type WishId = "softer" | "bouncier" | "lighter" | "stable" | "long" | "speed" | "cheaper" | "similar" | "successor";

export const WISHES: { id: WishId; label: string }[] = [
  { id: "softer", label: "もう少し柔らかく" },
  { id: "bouncier", label: "もう少し反発力が欲しい" },
  { id: "lighter", label: "もう少し軽く" },
  { id: "stable", label: "もう少し安定感が欲しい" },
  { id: "long", label: "長い距離を快適に走りたい" },
  { id: "speed", label: "もう少しスピードを出したい" },
  { id: "cheaper", label: "もう少し安く" },
  { id: "similar", label: "今の履き心地に近いもの" },
  { id: "successor", label: "同じシリーズの後継モデル" },
];

export type NextResult = {
  p: ShoeProfile;
  reason: string;
  diffs: string[];
  same: string[];
  merits: string[];
  cautions: string[];
  priceDiff: number | null;
  weightDiff: number | null;
};

export type NextAnswer = { results: NextResult[]; note: string | null; basis: string };

const FEEL: ShoeTrait[] = ["soft", "max-cushion", "bouncy", "plate", "light", "stability"];
const has = (p: ShoeProfile, ...t: ShoeTrait[]) => t.some((x) => p.traits.includes(x));
const yen = (n: number) => `${Math.abs(n).toLocaleString("ja-JP")}円`;

/** 今の一足との近さ（分類と用途の重なり。似たシューズに挙げていれば加点） */
export function closeness(a: ShoeProfile, b: ShoeProfile): number {
  const t = FEEL.filter((x) => a.traits.includes(x) === b.traits.includes(x)).length;
  const u = b.purposes.filter((x) => a.purposes.includes(x)).length * 0.5;
  return t + u + (a.similar.includes(b.series) ? 2 : 0) + (a.traits.includes("stability") === b.traits.includes("stability") ? 1 : 0);
}

function describe(cur: ShoeProfile, c: ShoeProfile): Omit<NextResult, "p" | "reason" | "merits"> {
  const diffs: string[] = [];
  const same: string[] = [];
  const cautions: string[] = [];
  for (const t of FEEL) {
    const a = cur.traits.includes(t);
    const b = c.traits.includes(t);
    if (a && b) same.push(TRAIT_LABEL[t]);
    else if (!a && b) diffs.push(`${TRAIT_LABEL[t]}の分類が加わる`);
    else if (a && !b) diffs.push(`${TRAIT_LABEL[t]}の分類ではなくなる`);
  }
  if (cur.purposes.includes("easy") && c.purposes.includes("easy")) same.push("毎日のジョグに使える");
  const priceDiff = cur.priceJpy != null && c.priceJpy != null ? c.priceJpy - cur.priceJpy : null;
  if (priceDiff != null && priceDiff !== 0) diffs.push(`定価が${yen(priceDiff)}${priceDiff > 0 ? "高い" : "安い"}`);
  if (priceDiff == null) cautions.push("定価を比べられません（どちらかが未確認）");
  const wd = weightDiff(cur.weight, c.weight);
  if (wd != null && Math.abs(wd) >= 5) diffs.push(`${Math.abs(wd)}g${wd > 0 ? "重い" : "軽い"}（${cur.weight!.sizeCm}cm の公表値どうし）`);
  if (wd == null && cur.weight && c.weight) cautions.push("重さは計測サイズが違うため、単純には比べられません");
  if (cur.dropMm != null && c.dropMm != null && Math.abs(c.dropMm - cur.dropMm) >= 4)
    cautions.push(`ドロップが${cur.dropMm}mm → ${c.dropMm}mmと大きく変わります。慣れるまでは短い距離から`);
  if (c.offStore) cautions.push("公式ストアに掲載がなくなっています。在庫は販売店で確認を");
  if (has(c, "plate")) cautions.push("プレート入りは、ゆっくりのジョグでは硬く感じることがあります");
  return { diffs, same, cautions, priceDiff, weightDiff: wd };
}

export function nextShoe(cur: ShoeProfile, wish: WishId, all: ShoeProfile[]): NextAnswer {
  // 候補：ほかのシリーズの現行（またはシリーズ）。後継・安くでは、同じシリーズの別の世代も
  const others = all.filter((p) => p.series !== cur.series && p.lifecycle !== "previous");
  const sameSeries = all.filter((p) => p.series === cur.series && p.id !== cur.id);
  const pick = (list: ShoeProfile[], ok: (c: ShoeProfile) => string | null, basis: string, n = 5): NextAnswer => {
    const scored = list
      .map((c) => ({ c, why: ok(c) }))
      .filter((x): x is { c: ShoeProfile; why: string } => Boolean(x.why))
      .sort((a, b) => closeness(cur, b.c) - closeness(cur, a.c));
    return {
      results: scored.slice(0, n).map(({ c, why }) => ({ p: c, reason: why, merits: [why], ...describe(cur, c) })),
      note: scored.length ? null : "この希望に合う候補は、いま登録しているシューズの中にありません。",
      basis,
    };
  };
  const FEEL_BASIS = "履き心地の希望は、編集上の分類（メーカーの製品分類にもとづく整理）で判断しています。同じくらい合うときは、今の一足に近い順に並べます。";

  switch (wish) {
    case "softer": {
      const soft = (p: ShoeProfile) => (has(p, "soft") ? 1 : 0) + (has(p, "max-cushion") ? 1 : 0);
      return pick(others, (c) => {
        if (soft(c) > soft(cur)) return soft(cur) ? "クッションの分類が今より厚い・やわらかい" : "やわらかい・厚いクッションの分類";
        if (cur.stackHeelMm != null && c.stackHeelMm != null && c.stackHeelMm - cur.stackHeelMm >= 3 && soft(c) >= soft(cur))
          return `かかとの厚さが${(c.stackHeelMm - cur.stackHeelMm).toFixed(1).replace(/\.0$/, "")}mm厚い（公表値）`;
        return null;
      }, FEEL_BASIS);
    }
    case "bouncier":
      return pick(others, (c) => (has(c, "bouncy", "plate") && !has(cur, "bouncy") ? (has(c, "plate") ? "プレート入りで、反発を感じやすい分類" : "弾む感覚の分類") : null), FEEL_BASIS);
    case "stable":
      if (has(cur, "stability")) return { results: [], note: "今のシューズは、すでに安定性（サポート）の分類です。足首やひざに不安がなければ、いまのままで十分かもしれません。", basis: "" };
      return pick(others, (c) => (has(c, "stability") ? "安定性（サポート）の分類" : null), FEEL_BASIS);
    case "long":
      return pick(others, (c) => (c.purposes.some((x) => x === "long" || x === "marathon") && has(c, "max-cushion", "soft") ? "長い距離向けの用途で、厚いクッションの分類" : null), FEEL_BASIS);
    case "speed":
      return pick(others, (c) => (c.purposes.includes("speed") ? (has(c, "plate") ? "スピード練習向けで、プレート入り" : "スピード練習向けの用途") : null), FEEL_BASIS);
    case "lighter": {
      if (!cur.weight) return { results: [], note: "今のシューズの重さが未確認のため、軽さでは比べられません。", basis: "" };
      if (cur.weight.sizeCm == null) return { results: [], note: "今のシューズの重さに計測サイズの記載がないため、軽さでは比べられません。", basis: "" };
      const r = pick([...others, ...sameSeries], (c) => {
        const d = weightDiff(cur.weight, c.weight);
        return d != null && d <= -15 ? `${-d}g軽い（同じ${cur.weight!.sizeCm}cmの公表値）` : null;
      }, `重さは、今のシューズと同じ ${cur.weight.sizeCm}cm で量った公表値どうしだけを比べています（計測サイズが違うモデルは対象外）。`);
      r.results.sort((a, b) => (a.weightDiff ?? 0) - (b.weightDiff ?? 0));
      if (!r.results.length) r.note = `同じ ${cur.weight.sizeCm}cm で量った公表値で、15g以上軽いモデルは見つかりませんでした。計測サイズの違うモデルは比べていません。`;
      return r;
    }
    case "cheaper": {
      if (cur.priceJpy == null) return { results: [], note: "今のシューズの定価が未確認のため、価格では比べられません。", basis: "" };
      const r = pick([...others, ...sameSeries], (c) =>
        c.priceJpy != null && cur.priceJpy! - c.priceJpy >= 1000 ? (c.series === cur.series ? `同じシリーズの${c.lifecycle === "previous" ? "一つ前の世代" : "別の世代"}で、定価が${yen(cur.priceJpy! - c.priceJpy)}安い` : `定価が${yen(cur.priceJpy! - c.priceJpy)}安い`) : null,
      `定価（税込・公式の通常価格）で比べています。セール価格ではありません。同じくらい安いなら、今の一足に近い順です。`);
      return r;
    }
    case "similar":
      return pick(others, (c) => (closeness(cur, c) >= 6 || cur.similar.includes(c.series) ? (cur.similar.includes(c.series) ? "研究所で「似たシューズ」に挙げているモデル" : "分類と用途の多くが重なる") : null), "近さは、編集上の分類と用途の重なりで判断しています。", 4);
    case "successor": {
      const newer = sameSeries.filter((p) => cur.generation != null && p.generation != null && p.generation > cur.generation);
      if (cur.generation == null) return { results: [], note: "今のシューズの世代が登録されていないため、後継モデルを判断できません。", basis: "" };
      if (!newer.length)
        return {
          results: [],
          note: cur.lifecycle === "current" ? "これが、いま登録している最新の世代です。" : "後継の世代は、まだ登録していません。",
          basis: "",
        };
      return {
        results: newer.map((c) => ({ p: c, reason: "同じシリーズの後継モデル", merits: ["同じシリーズの後継モデル"], ...describe(cur, c) })),
        note: null,
        basis: "前作からの変更点は、世代比較のページで、メーカー公式の原文とともに確かめられます。",
      };
    }
  }
}
