/**
 * 研究・連載
 * ------------------------------------------------------------------
 * 記事の front matter に `series: { id: run-beautifully, order: 2 }` と書くと、
 * 連載のページ（path）と記事の見出しに自動で並ぶ。
 * 公開済みの記事が1本もない連載は、ページを作らない（空のカテゴリーを公開しない）。
 */
export type SeriesInfo = {
  id: string;
  title: string;
  path: string;
  question: string;
  intro: string;
  /** これから探究するテーマ（記事ではない。リンクは作らない） */
  themes: string[];
  /** 書き方の約束（科学的知見・観察・仮説・感想を分ける） */
  principles: string[];
};

export const seriesList: SeriesInfo[] = [
  {
    id: "run-beautifully",
    title: "美しく走る。",
    path: "/run-beautifully",
    question: "なぜ、一流の選手の動きは美しいのか。",
    intro:
      "速さではなく、動きの美しさから走ることを考える研究連載です。脱力、余裕、リズム、重心。一流の選手の走りを手がかりに、市民ランナーが明日から試せることを、少しずつ探っていきます。",
    themes: [
      "脱力とパフォーマンス",
      "余裕と身体操作",
      "力みの少ないフォーム",
      "リズムと重心移動",
      "効率性と美しさの関係",
      "40代からの身体の可能性",
      "楽しむことと成長の関係",
      "サッカーとランニングに共通する身体操作",
    ],
    principles: [
      "研究で確かめられていること（科学的知見）は、出典をつけて書きます",
      "映像や報道から読み取ったことは「観察」として書きます",
      "まだ確かめられていない考えは「仮説」と書きます",
      "運営者が走って感じたことは「感想」として、ほかと分けて書きます",
    ],
  },
];

export const getSeriesInfo = (id: string) => seriesList.find((s) => s.id === id);
