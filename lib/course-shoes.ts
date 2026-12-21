import type { CourseSummary } from "./course-moods.ts";
import type { ShoePurposeId } from "./types.ts";

/**
 * コースの特徴から、合うシューズの「タイプ」を出す（商品名ではない）。
 * 研究所に該当するページがあるときだけリンクする。トレイル用は研究所で扱っていないため、リンクしない。
 */
export type ShoeType = { type: string; why: string; purpose?: ShoePurposeId };

export function shoeTypeFor(c: CourseSummary): ShoeType {
  const has = (...t: string[]) => t.some((x) => c.tags.includes(x));
  if (has("山", "縦走")) return { type: "トレイルランニングシューズ", why: "土の山道と、石段や急な下りがあるため。靴底に溝があり、足首まわりが安定するものを（研究所ではまだ扱っていません）" };
  if (c.km != null && c.km >= 10) return { type: "クッション性を重視したモデル", why: `${c.km.toFixed(1)}kmと長いため。後半も脚を守ってくれるものを`, purpose: "cushion" };
  if (has("坂道")) return { type: "クッションのあるデイリートレーナー", why: "舗装の坂道があり、下りで脚に衝撃がかかりやすいため", purpose: "cushion" };
  return { type: "デイリートレーナー（毎日のジョグ用）", why: "舗装された平らな道が中心のため。特別なシューズは要りません", purpose: "easy" };
}
