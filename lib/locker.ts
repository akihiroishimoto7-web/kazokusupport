import type { Run } from "./runlog";

/** 端末に保存するキー（マイシューズ） */
export const LOCKER_KEY = "rlh-locker-v1";
import type { ShoePurposeId } from "./types";

/**
 * マイシューズ（保有シューズの管理）の計算。純粋関数（tests/locker.test.mjs）。
 * - 保存は利用者の端末（localStorage）だけ。サーバーには送らない
 * - 買い替えの目安（km）は、利用者が自分で決める。サイトから「◯km で交換」とは言わない（確かな根拠を示せないため）
 */

export type LockerShoe = {
  id: string;
  /** 表示名（例: Brooks Ghost 18） */
  label: string;
  /** サイトのシリーズ slug（content/shoes.ts）。自由入力の靴は null */
  series: string | null;
  /** 使い始めた日 */
  since: string;
  /** 登録した時点で、すでに走っていた距離 */
  startKm: number;
  /** 利用者が決めた、見直しの目安（km）。未設定なら null */
  targetKm: number | null;
  /** 引退（もう走らない） */
  retired?: boolean;
};

export type LockerRun = Run & { shoe?: string };

export function mileage(shoe: LockerShoe, runs: LockerRun[]): number {
  const logged = runs.filter((r) => r.shoe === shoe.id).reduce((a, r) => a + r.km, 0);
  return Math.round((shoe.startKm + logged) * 10) / 10;
}

export type Wear = { km: number; ratio: number | null; state: "fresh" | "mid" | "review" | "unset" };

/** 目安に対する進み具合。目安は利用者が決めた値。90%を超えたら「見直し」 */
export function wear(shoe: LockerShoe, runs: LockerRun[]): Wear {
  const km = mileage(shoe, runs);
  if (!shoe.targetKm || shoe.targetKm <= 0) return { km, ratio: null, state: "unset" };
  const ratio = Math.min(km / shoe.targetKm, 9.99);
  return { km, ratio, state: ratio >= 0.9 ? "review" : ratio >= 0.5 ? "mid" : "fresh" };
}

/** 用途のまとまり。シリーズの purposes を、ローテーションの観点で4つに束ねる */
export const ROLE_OF: Record<ShoePurposeId, "daily" | "long" | "speed" | "support"> = {
  first: "daily",
  easy: "daily",
  value: "daily",
  cushion: "long",
  long: "long",
  marathon: "long",
  speed: "speed",
  stability: "support",
};

export const ROLE_LABEL = {
  daily: "ふだんのジョグ",
  long: "長い距離・クッション",
  speed: "速い練習",
  support: "支え（安定性）",
} as const;

export type Role = keyof typeof ROLE_LABEL;

/** 走っている靴（引退していない）が、どの用途をカバーしているか */
export function coverage(shoes: LockerShoe[], purposesOf: (series: string) => ShoePurposeId[]): Record<Role, string[]> {
  const out: Record<Role, string[]> = { daily: [], long: [], speed: [], support: [] };
  for (const s of shoes.filter((x) => !x.retired && x.series)) {
    const roles = new Set(purposesOf(s.series!).map((p) => ROLE_OF[p]));
    for (const r of roles) out[r].push(s.id);
  }
  return out;
}

/**
 * ローテーションについての一言。押しつけず、「足りない」ではなく「こういう選択肢もある」と伝える。
 * 2足目が必要だとは言わない。
 */
export function rotationNotes(shoes: LockerShoe[], cov: Record<Role, string[]>): string[] {
  const active = shoes.filter((s) => !s.retired);
  const notes: string[] = [];
  if (!active.length) return ["まず、いま履いている一足を登録してみてください。"];
  if (active.length === 1) {
    notes.push("一足でも、走ることは十分にできます。2足目は、いまの一足に不満が出てから考えても遅くありません。");
  }
  const dup = (Object.keys(cov) as Role[]).filter((r) => cov[r].length >= 2);
  if (dup.length) notes.push(`「${dup.map((r) => ROLE_LABEL[r]).join("」「")}」に向く靴が複数あります。履き分けるなら、日によって役割を変えてみるのも一つの方法です。`);
  if (active.length >= 2 && !cov.speed.length) notes.push("速い練習に向く靴はありません。速い練習をしないなら、必要ありません。");
  return notes;
}

/** 端末に保存したデータの読み書き（壊れたデータでも落ちないように） */
export function parseLocker(raw: string | null): LockerShoe[] {
  try {
    const v = JSON.parse(raw ?? "[]");
    if (!Array.isArray(v)) return [];
    return v
      .filter((s) => s && typeof s.id === "string" && typeof s.label === "string")
      .map((s) => ({
        id: s.id,
        label: String(s.label).slice(0, 80),
        series: typeof s.series === "string" ? s.series : null,
        since: typeof s.since === "string" ? s.since : "",
        startKm: Number.isFinite(+s.startKm) && +s.startKm >= 0 ? +s.startKm : 0,
        targetKm: Number.isFinite(+s.targetKm) && +s.targetKm > 0 ? +s.targetKm : null,
        retired: Boolean(s.retired),
      }));
  } catch {
    return [];
  }
}
