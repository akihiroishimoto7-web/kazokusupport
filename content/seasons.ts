import type { Season } from "@/lib/types";

/**
 * 季節を走る。
 * ------------------------------------------------------------------
 * 季節ごとの短い言葉と、表示のきまり。開花・紅葉・当日の天気は確かめずに断定しない。
 * 中身は自動で集める：
 *   コース … content/courses.ts の seasonNotes にその季節の一文があるもの
 *   記事   … front matter の seasons がその季節を含み、通年（4季すべて）ではないもの
 * 合わせて2件に満たない季節は、セクションごと出さない。
 */
export const SEASONS: Record<Season, { name: string; title: string; lede: string; months: number[] }> = {
  spring: { name: "春", title: "春の桜", lede: "川沿いに桜の木が多い街です。咲きぐあいは年と場所で変わるので、出かける前に確かめてください。", months: [3, 4, 5] },
  summer: { name: "夏", title: "夏の木陰", lede: "暑い季節は、早朝か日が落ちてから。木陰と水を探しながら、短めに。", months: [6, 7, 8] },
  autumn: { name: "秋", title: "秋の紅葉", lede: "走りやすい季節です。色づきは年と場所で変わるので、出かける前に確かめてください。", months: [9, 10, 11] },
  winter: { name: "冬", title: "冬の澄んだ空気", lede: "空気が乾いて、遠くの山や島まで見える日があります。走り出しは、からだが温まるまでゆっくり。", months: [12, 1, 2] },
};

/** 日本時間の月から季節を決める */
export function seasonOf(date: Date): Season {
  const m = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric" }).format(date));
  return (Object.keys(SEASONS) as Season[]).find((s) => SEASONS[s].months.includes(m))!;
}

export const SEASON_MIN_ITEMS = 2;
