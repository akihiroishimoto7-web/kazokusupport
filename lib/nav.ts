/**
 * サイトの入口。3本の柱（広島を走る／自分に合う一足を／走ること、生きること）と、道具箱（ツール）。
 * ヘッダー・メニュー・フッター・下部タブで共通に使う。URL は変えない（既存のページをまとめ直しただけ）。
 */
export type NavItem = { href: string; label: string; note?: string };
export type Pillar = { id: "places" | "shoes" | "life"; en: string; label: string; short: string; href: string; items: NavItem[] };

export const pillars: Pillar[] = [
  {
    id: "places",
    en: "PLACES",
    label: "広島を走る。",
    short: "コース",
    href: "/courses",
    items: [
      { href: "/courses", label: "広島ランニングコース図鑑", note: "川沿い、海辺、公園、山" },
      { href: "/race#calendar", label: "走る暦", note: "広島の大会と、交通規制" },
    ],
  },
  {
    id: "shoes",
    en: "SHOES",
    label: "自分に合う一足を。",
    short: "シューズ",
    href: "/shoes",
    items: [
      { href: "/shoes", label: "ランニングシューズ研究所", note: "悩みから探す、合う一足" },
      { href: "/shoes/next", label: "次の一足を、今の一足から" },
      { href: "/tools/shoe-finder", label: "シューズ診断" },
      { href: "/shoes/map", label: "ポジショニングマップ" },
      { href: "/shoes/models", label: "新旧モデルの比較" },
      { href: "/shoes/compare", label: "シューズをくらべる" },
      { href: "/tools/rotation", label: "履き分け診断" },
      { href: "/deals", label: "セール情報" },
    ],
  },
  {
    id: "life",
    en: "LIFE",
    label: "走ること、生きること。",
    short: "ライフ",
    href: "/life",
    items: [
      { href: "/start", label: "はじめてのランニング", note: "最初の一歩と、最初の1か月" },
      { href: "/essays", label: "読みもの", note: "走りながら考えたこと" },
      { href: "/run-beautifully", label: "美しく走る。", note: "なぜ、一流の選手の動きは美しいのか" },
      { href: "/features", label: "特集" },
      { href: "/care", label: "長く走る", note: "からだ・健康寿命" },
      { href: "/gear", label: "補給と道具" },
      { href: "/race", label: "はじめてのマラソン大会" },
    ],
  },
];

export const toolsNav: NavItem[] = [
  { href: "/tools/shoe-finder", label: "シューズ診断" },
  { href: "/tools/my-shoes", label: "マイシューズ" },
  { href: "/tools/rotation", label: "履き分け診断" },
  { href: "/tools/log", label: "記録ノート" },
  { href: "/tools/pace", label: "ペース計算" },
  { href: "/tools/race-checklist", label: "大会の持ち物" },
];

/** これまでの入口（フッターなどで使う一覧）。柱の中身から作る */
export const mainNav = pillars.flatMap((p) => p.items.filter((i) => i.note)).map((i) => ({ ...i, short: i.label, note: i.note ?? "" }));

export const subNav = [
  { href: "/tools", label: "診断とツール" },
  { href: "/about", label: "運営者について" },
  { href: "/policy", label: "編集方針・広告について" },
  { href: "/credits", label: "写真のクレジット" },
] as const;
