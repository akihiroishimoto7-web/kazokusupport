import { MOOD_RULES, type CourseSummary } from "./course-moods.ts";

/**
 * 所要時間と「今日の一本」の提案
 * ------------------------------------------------------------------
 * すべてルールで決める（生成AIや外部APIは使わない）。ルールは画面にも書く。
 * 所要時間 = 距離 × ペース ＋ 上り10mごとに1分（山歩きの目安「上り600mで1時間」と同じ割合）
 */

export const PACES = [
  { id: "walk", label: "ウォーキング", minPerKm: 12, note: "時速5kmの目安" },
  { id: "slow", label: "ゆっくりジョグ", minPerKm: 8 },
  { id: "jog", label: "普通のジョグ", minPerKm: 7 },
  { id: "steady", label: "しっかり走る", minPerKm: 5.5 },
] as const;

/** コース詳細の早見表に並べるペース（分/km） */
export const TABLE_PACES = [5, 6, 7, 8, 9] as const;
export const WALK_PACE = 12;

export function minutesFor(km: number, minPerKm: number, gainM = 0): number {
  return km * minPerKm + gainM / 10;
}

export function formatMinutes(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m}分`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}時間${r}分` : `${h}時間`;
}

/** 「5:30」「5分30秒」「5.5」などを、分/km の数に。読めなければ null */
export function parsePace(input: string): number | null {
  const t = input.trim().replace(/[：]/g, ":").replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  let m = t.match(/^(\d{1,2}):(\d{1,2})$/) ?? t.match(/^(\d{1,2})分\s*(\d{1,2})秒?$/);
  if (m) {
    const v = Number(m[1]) + Number(m[2]) / 60;
    return v >= 2 && v <= 30 && Number(m[2]) < 60 ? v : null;
  }
  m = t.match(/^(\d{1,2}(?:\.\d+)?)(?:分)?$/);
  if (m) {
    const v = Number(m[1]);
    return v >= 2 && v <= 30 ? v : null;
  }
  return null;
}

/* ---------------------------------------------------------------- 今日の一本 */

export const TIME_OPTIONS = [
  { min: 15, label: "15分" },
  { min: 30, label: "30分" },
  { min: 45, label: "45分" },
  { min: 60, label: "60分" },
  { min: 90, label: "90分以上" },
] as const;

export type PlanMoodId = "relax" | "mind" | "view" | "nature" | "together" | "push" | "explore";

const flat = (c: CourseSummary) => c.tags.includes("平坦") || (c.km != null && c.gainM != null && c.gainM / c.km <= 3);

export const PLAN_MOODS: { id: PlanMoodId; label: string; rule: (c: CourseSummary) => string | null }[] = [
  { id: "relax", label: "のんびりしたい", rule: (c) => (flat(c) ? "ほぼ平らな道" : null) },
  { id: "mind", label: "頭を空っぽにしたい", rule: MOOD_RULES.mind },
  { id: "view", label: "美しい景色を楽しみたい", rule: MOOD_RULES.view },
  { id: "nature", label: "自然に触れたい", rule: MOOD_RULES.nature },
  { id: "together", label: "誰かと一緒に走りたい", rule: (c) => (flat(c) && c.kind !== "one-way" ? "平らで、同じ場所に戻ってこられる" : null) },
  { id: "push", label: "少し頑張りたい", rule: (c) => MOOD_RULES.hill(c) ?? (c.km != null && c.km >= 8 ? `${c.km.toFixed(1)}kmの長い道` : null) },
  { id: "explore", label: "知らない街を探索したい", rule: (c) => (c.kind === "one-way" && c.km != null && c.km >= 5 ? "片道で、別の街へ抜ける" : null) },
];

export type Suggestion = { course: CourseSummary; minutes: number; how: string; reasons: string[] };

/**
 * 条件に合うコースを最大3件。
 * - 気分のルールに合うこと
 * - 時間に収まること：周回は何周かで、往復は途中で折り返して合わせられる。片道は短くできないので、時間内に収まるものだけ
 * - 実走済みを、同じくらい合うものの中で先に
 */
export function suggest(list: CourseSummary[], opt: { minutes: number; mood: PlanMoodId; minPerKm: number }): Suggestion[] {
  const mood = PLAN_MOODS.find((m) => m.id === opt.mood)!;
  const T = opt.minutes;
  const out: (Suggestion & { score: number })[] = [];
  for (const c of list) {
    if (c.km == null || !c.kind) continue;
    const why = mood.rule(c);
    if (!why) continue;
    const once = minutesFor(c.km, opt.minPerKm, c.gainM ?? 0);
    // 「90分以上」は上限をゆるく（2時間半まで）
    const upper = T >= 90 ? T * 1.7 : T * 1.1;
    let minutes = once;
    let how = "";
    if (once <= upper) {
      if (c.kind === "loop" && once * 2 <= upper && once < T * 0.6) {
        const laps = Math.min(4, Math.floor(Math.min(upper, T * 1.1) / once));
        minutes = once * laps;
        how = `${laps}周で約${formatMinutes(minutes)}`;
      } else {
        how = `${c.kind === "loop" ? "1周" : c.kind === "out-and-back" ? "往復" : "片道"}で約${formatMinutes(once)}`;
      }
    } else if (c.kind === "out-and-back") {
      minutes = T;
      how = `途中で折り返して、約${formatMinutes(T)}に（全部で約${formatMinutes(once)}）`;
    } else continue;
    // 時間の半分にも満たないものは、合わないとみなす
    if (minutes < T * 0.5) continue;
    // 時間を使い切れるほど、また実走済みほど上に（「90分以上」は90分を超えても減点しない）
    const fit = T >= 90 && minutes >= T ? 0 : Math.abs(T - minutes) / T;
    const score = fit - (c.status === "surveyed" ? 0.15 : 0);
    const reasons = [why, how];
    if (c.status === "surveyed") reasons.push("運営者が実際に走った（歩いた）道");
    if (c.kind === "one-way") reasons.push("片道なので、帰りの電車やバスを確かめて");
    out.push({ course: c, minutes, how, reasons, score });
  }
  return out
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map(({ score: _s, ...rest }) => rest);
}

/** 条件に合うものがないとき：ほかの時間なら見つかるかを調べて、変え方を提案する */
export function alternatives(list: CourseSummary[], opt: { minutes: number; mood: PlanMoodId; minPerKm: number }): string[] {
  const tips: string[] = [];
  for (const t of TIME_OPTIONS) {
    if (t.min === opt.minutes) continue;
    const n = suggest(list, { ...opt, minutes: t.min }).length;
    if (n) {
      tips.push(`時間を「${t.label}」にすると、${n}本見つかります`);
      break;
    }
  }
  for (const m of PLAN_MOODS) {
    if (m.id === opt.mood) continue;
    const n = suggest(list, { ...opt, mood: m.id }).length;
    if (n) {
      tips.push(`気分を「${m.label}」にすると、${n}本見つかります`);
      break;
    }
  }
  return tips;
}
