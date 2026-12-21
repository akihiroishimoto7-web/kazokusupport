import { ROLE_LABEL, ROLE_OF, type Role } from "./locker.ts";
import type { ShoeProfile } from "./shoe-profile.ts";

/**
 * 履き分け診断。持っている靴と、走り方から「いまの靴で足りているか」を、決まったルールだけで答える（AI は使わない）。
 * - 足りていれば、はっきり「買い足し不要」と言う
 * - 足りない役割があるときだけ候補を出す。候補は安い順（前の世代を含む）。紹介料では並べ替えない
 * テスト：tests/rotation.test.mjs
 */

export type Workouts = "none" | "sometimes" | "weekly";
export type Goal = "health" | "10k" | "half" | "full" | "time";

export type RotationInput = {
  /** 持っている靴（シリーズの slug。自由入力の靴は役割を選んでもらう） */
  owned: { label: string; series: string | null; roles?: Role[] }[];
  runsPerWeek: number;
  monthlyKm: number;
  workouts: Workouts;
  goal: Goal;
  /** 予算の上限（円）。未設定なら null */
  budget: number | null;
};

export const GOAL_LABEL: Record<Goal, string> = {
  health: "健康のため・気持ちよく走る",
  "10k": "10kmまでの大会",
  half: "ハーフマラソン",
  full: "フルマラソン",
  time: "記録を縮めたい",
};

export const WORKOUT_LABEL: Record<Workouts, string> = {
  none: "しない",
  sometimes: "ときどき",
  weekly: "毎週する",
};

export type RotationResult = {
  enough: boolean;
  /** この走り方で必要な役割 */
  needed: Role[];
  coverage: Record<Role, string[]>;
  missing: Role[];
  duplicates: Role[];
  plan: { day: string; shoe: string }[];
  candidates: { role: Role; items: ShoeProfile[] }[];
  notes: string[];
};

/** 走り方から、必要な役割を決める（ルールは画面にもそのまま書く） */
export function neededRoles(i: Pick<RotationInput, "monthlyKm" | "workouts" | "goal">): Role[] {
  const out: Role[] = ["daily"];
  if (i.monthlyKm >= 100 || i.goal === "half" || i.goal === "full") out.push("long");
  if (i.workouts === "weekly" || (i.goal === "time" && i.workouts !== "none")) out.push("speed");
  return out;
}

export function rolesOf(o: RotationInput["owned"][number], purposesOf: (series: string) => ShoeProfile["purposes"]): Role[] {
  if (o.roles?.length) return o.roles;
  if (!o.series) return [];
  const r = new Set(purposesOf(o.series).map((p) => ROLE_OF[p]));
  // 長い距離に向く靴は、ふだんのジョグにも使える
  if (r.has("long")) r.add("daily");
  return [...r];
}

export function diagnoseRotation(i: RotationInput, profiles: ShoeProfile[]): RotationResult {
  const purposesOf = (s: string) => profiles.find((p) => p.series === s)?.purposes ?? [];
  const coverage: Record<Role, string[]> = { daily: [], long: [], speed: [], support: [] };
  for (const o of i.owned) for (const r of rolesOf(o, purposesOf)) coverage[r].push(o.label);

  const needed = neededRoles(i);
  const missing = i.owned.length ? needed.filter((r) => !coverage[r].length) : needed;
  const duplicates = (Object.keys(coverage) as Role[]).filter((r) => r !== "daily" && coverage[r].length >= 2);
  const enough = i.owned.length > 0 && missing.length === 0;

  const pick = (r: Role) => coverage[r][0] ?? coverage.daily[0] ?? i.owned[0]?.label ?? "いまの一足";
  const plan: RotationResult["plan"] = [{ day: "ふだんのジョグ", shoe: pick("daily") }];
  if (needed.includes("long")) plan.push({ day: "長く走る日", shoe: pick("long") });
  if (needed.includes("speed")) plan.push({ day: "速い練習の日", shoe: pick("speed") });

  const owned = new Set(i.owned.map((o) => o.series).filter(Boolean));
  const candidates = missing.map((role) => ({
    role,
    items: profiles
      .filter((p) => !owned.has(p.series) && !p.offStore && p.priceJpy != null && (i.budget == null || p.priceJpy <= i.budget))
      .filter((p) => p.purposes.some((x) => ROLE_OF[x] === role))
      .sort((a, b) => a.priceJpy! - b.priceJpy!)
      .slice(0, 3),
  }));

  const notes: string[] = [];
  if (!i.owned.length) notes.push("まず、いま履いている靴を選んでください。持っていなければ、ふだんのジョグ用の一足から始めれば十分です。");
  if (enough && i.owned.length === 1) notes.push("一足でも、この走り方なら十分です。2足目は、いまの靴に不満が出てから考えても遅くありません。");
  if (duplicates.length) notes.push(`「${duplicates.map((r) => ROLE_LABEL[r]).join("」「")}」に向く靴が複数あります。新しく買うより、いまある靴を日によって使い分けてみてください。`);
  if (!needed.includes("speed") && coverage.speed.length) notes.push("速い練習用の靴をお持ちですが、いまの走り方なら出番は少なめかもしれません。");
  if (candidates.some((c) => !c.items.length)) notes.push("予算の範囲で、公式価格を確認できた候補が見つからない役割があります。予算を広げるか、前の世代の値下がりを待つのも一つの方法です。");
  return { enough, needed, coverage, missing, duplicates, plan, candidates, notes };
}
