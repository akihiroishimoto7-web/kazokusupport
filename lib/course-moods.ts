import type { Course } from "./types.ts";

/**
 * コースの「気分」と「信頼性」
 * ------------------------------------------------------------------
 * 気分のタグは、データから合理的に判断できることだけで決める（推測しない）。
 *   使う情報：タグ（川沿い・海・山・坂道・公園・お城）、距離、累積標高、ルートの形（周回・往復・片道）
 *   使わない情報：夜の明るさ、交通量、路面、混雑（現地で確かめていないため）
 * 画面には、気分ごとに「なぜこのコースなのか」の根拠を短く出す。
 * コース図鑑の絞り込み・トップの「今日のコース」・コース提案で共通に使う。
 */

export type CourseSummary = {
  slug: string;
  name: string;
  catch: string;
  area: string;
  wards: string[];
  status: Course["status"];
  kind: "loop" | "out-and-back" | "one-way" | null;
  km: number | null;
  gainM: number | null;
  tags: string[];
};

export type MoodId = "mind" | "water" | "view" | "talk" | "short" | "nature" | "adventure" | "hill";

export const MOODS: { id: MoodId; label: string }[] = [
  { id: "mind", label: "頭を空っぽにしたい" },
  { id: "water", label: "水辺を走りたい" },
  { id: "view", label: "美しい景色に出会いたい" },
  { id: "talk", label: "誰かとおしゃべりしながら" },
  { id: "short", label: "仕事帰りに、少しだけ" },
  { id: "nature", label: "自然の中に身を置きたい" },
  { id: "adventure", label: "休日に、小さな冒険を" },
  { id: "hill", label: "坂道に挑戦したい" },
];

const has = (c: CourseSummary, ...t: string[]) => t.some((x) => c.tags.includes(x));
/** 1kmあたりの上り（m）。平らかどうかの判断に使う */
const climbPerKm = (c: CourseSummary) => (c.km && c.gainM != null ? c.gainM / c.km : null);
const isFlat = (c: CourseSummary) => has(c, "平坦") || (climbPerKm(c) != null && climbPerKm(c)! <= 3);
const isHilly = (c: CourseSummary) => has(c, "坂道", "山") || (climbPerKm(c) != null && climbPerKm(c)! >= 8);

/** 気分ごとの判定。合えば根拠の一文を、合わなければ null を返す */
export const MOOD_RULES: Record<MoodId, (c: CourseSummary) => string | null> = {
  mind: (c) =>
    isFlat(c) && (c.kind === "loop" || c.kind === "out-and-back") && (c.km ?? 0) >= 2
      ? `平らな${c.kind === "loop" ? "周回" : "往復"}で、道を考えずに同じリズムで走れる`
      : null,
  water: (c) =>
    has(c, "川沿い") && has(c, "海", "海沿い") ? "川沿いから、海辺へ" : has(c, "海", "海沿い") ? "海沿いを走る" : has(c, "川沿い") ? "川に沿って走る" : null,
  view: (c) => (has(c, "海", "海沿い") ? "開けた海が見える" : has(c, "お城") ? "広島城のお堀に沿って走る" : null),
  talk: (c) => (isFlat(c) && c.km != null && c.km >= 2 && c.km <= 6 && c.kind === "loop" ? "平らで、ほどよい長さの周回" : null),
  short: (c) => (c.km != null && c.km <= 4 ? `${c.km.toFixed(1)}kmの短い道` : null),
  nature: (c) => (has(c, "山") ? "山の道を歩いて、走る" : has(c, "公園") ? "公園の緑の中を走る" : null),
  adventure: (c) =>
    (c.kind === "one-way" && (c.km == null || c.km >= 5)) || c.status === "guide"
      ? "片道で、別の街へ抜ける"
      : c.km != null && c.km >= 8
        ? `${c.km.toFixed(1)}kmの長い道`
        : null,
  hill: (c) =>
    isHilly(c) ? (c.gainM != null && c.gainM > 0 ? `上りが多い（累積標高 ${c.gainM}m）` : "坂道や山道がある") : null,
};

export function moodsOf(c: CourseSummary): MoodId[] {
  return MOODS.filter((m) => MOOD_RULES[m.id](c)).map((m) => m.id);
}

/* ---------------------------------------------------------------- 信頼性 */

export type Reliability = "surveyed" | "routed" | "research";

export const RELIABILITY: Record<Reliability, { label: string; note: string }> = {
  surveyed: { label: "実走済み", note: "運営者が実際に走った（歩いた）道" },
  routed: { label: "想定ルート", note: "地図データから作ったルート。運営者はまだ走っていません" },
  research: { label: "調査中", note: "場所と案内の紹介。ルートはまだ確かめていません" },
};

export function reliabilityOf(status: Course["status"]): Reliability {
  return status === "surveyed" ? "surveyed" : status === "routed" ? "routed" : "research";
}

/* ---------------------------------------------------------------- 距離の目安 */

export const DISTANCE_BANDS = [
  { id: "s", label: "〜3km", min: 0, max: 3 },
  { id: "m", label: "3〜6km", min: 3, max: 6 },
  { id: "l", label: "6〜10km", min: 6, max: 10 },
  { id: "xl", label: "10km〜", min: 10, max: Infinity },
] as const;

/* ---------------------------------------------------------------- 今日のコース（トップ） */

/**
 * トップの「今日、どこを走ろう。」に出す1本。
 * 実走済みのコースを優先し、日付で順にめぐる（毎日少しずつ違う道に出会える）。
 * 実走済みがなければ、ルートのあるコースから選ぶ。
 */
export function pickTodayCourse<T extends { status: Course["status"]; route?: unknown }>(list: T[], date: Date): T | null {
  const surveyed = list.filter((c) => c.status === "surveyed" && c.route);
  const pool = surveyed.length ? surveyed : list.filter((c) => c.status === "routed" && c.route);
  if (!pool.length) return null;
  const day = Math.floor(date.getTime() / 86_400_000);
  return pool[day % pool.length]!;
}
