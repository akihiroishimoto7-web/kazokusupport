/**
 * ROAD TESTED｜実走レビュー
 * ------------------------------------------------------------------
 * 運営者が実際に履いて走ったシューズの記録。運営者本人から提供された内容だけを書く（AI が感想を作らない）。
 * 1足につき1件。使った距離ごとの印象（購入直後・50km・100km・300km など）を milestones に足していく。
 * ここに登録があるシューズだけ、詳細ページに「ROAD TESTED｜実走レビュー」が出る。
 * 入力の手順とテンプレート：docs/templates/road-test.md
 */
export type RoadTest = {
  /** content/shoes.ts のシリーズの slug */
  shoe: string;
  /** 履いたモデル（世代まで。例：GEL-NIMBUS 28） */
  model: string;
  size: string;
  /** 足幅（例：標準・2E） */
  width?: string;
  /** 使い始めた日 */
  since: string;
  /** これまでの距離（km）と、最後に書き足した日 */
  distanceKm: number;
  updatedAt: string;
  /** よく走るペース（例：キロ6分30秒〜7分） */
  pace?: string;
  /** 走ったコース（content/courses.ts の slug） */
  courses?: string[];
  weather?: string;
  firstImpression: string;
  longRunImpression?: string;
  likes: string[];
  concerns: string[];
  /** もう一度買いたいか */
  buyAgain?: "yes" | "no" | "undecided";
  /** 運営者が撮った写真（content/photos.ts の ID） */
  photos?: string[];
  /** 使った距離ごとの印象 */
  milestones: { km: number; date?: string; note: string }[];
};

export const roadTests: RoadTest[] = [];

export const roadTestFor = (shoe: string) => roadTests.find((r) => r.shoe === shoe) ?? null;
