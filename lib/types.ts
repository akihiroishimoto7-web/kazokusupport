/**
 * RUN LIFE HIROSHIMA — コンテンツの型定義
 *
 * すべてのデータ（記事・シューズ・道具・コース・写真）はここで型を決め、
 * content/ 以下のファイルで中身を管理します。表示コンポーネントは型だけを知っていればよく、
 * 中身の追加・更新は content/ を編集するだけで完結します。
 */

/** YYYY-MM-DD 形式の日付文字列 */
export type ISODate = string;

/** 出典 */
export type Source = {
  title: string;
  url?: string;
  publisher?: string;
  /** 内容を確認した日（YYYY-MM-DD） */
  checkedAt?: ISODate;
};

/**
 * 確認状態つきの事実。
 * - value が null … まだ調べていない（画面には「未確認」と表示）
 * - verified が false … 値はあるが一次情報で確認できていない（「要確認」と表示）
 * - verified が true … 出典つきで確認済み
 */
export type Fact<T> = {
  value: T | null;
  verified: boolean;
  source?: Source;
  note?: string;
};

/* ---------------------------------------------------------------- 写真 */

export type PhotoCredit =
  | { kind: "self"; note?: string }
  | {
      kind: "licensed";
      author: string;
      license: string;
      licenseUrl?: string;
      sourceUrl: string;
      /** 元ファイル名など */
      sourceTitle?: string;
    };

export type Photo = {
  id: string;
  /** public/ からのパス */
  src: string;
  width: number;
  height: number;
  alt: string;
  /** 画面に出すキャプション（撮影地など） */
  caption?: string;
  /** 撮影地が広島の特定の場所であると確認できている場合のみ true */
  isHiroshima: boolean;
  /** 撮影地の名称。isHiroshima が false のときは「イメージ」など */
  place: string;
  credit: PhotoCredit;
  /** object-position（例: "50% 60%"） */
  focus?: string;
};

/* ---------------------------------------------------------------- 記事 */

export type CategoryId =
  | "start"
  | "shoes"
  | "gear"
  | "hiroshima"
  | "care"
  | "race"
  | "essay";

export type Season = "spring" | "summer" | "autumn" | "winter";
export type Level = "first" | "beginner" | "intermediate";

export type ArticleMeta = {
  slug: string;
  title: string;
  /** 一覧やOGPに使う短い説明（80〜120字目安） */
  description: string;
  /** 記事冒頭のリード文（任意） */
  lede?: string;
  category: CategoryId;
  tags: string[];
  status: "published" | "draft";
  publishedAt: ISODate;
  updatedAt: ISODate;
  /** 写真ID（content/photos.ts） */
  hero?: string;
  seasons: Season[];
  levels: Level[];
  /** 連載・シリーズ（例: はじめてのランニング）の順番 */
  series?: { id: string; order: number };
  related: string[];
  sources: Source[];
  /** 医療・健康に関わる記事は true（免責表示が自動で付きます） */
  medical: boolean;
  /** トップの「何から始めよう？」で答える質問 */
  answers?: string;
  readingMinutes: number;
  /** 媒体ごとの公開可否（docs/EDITORIAL.md） */
  channels: ChannelPlan;
};

/**
 * 媒体ごとの公開可否
 *   site      … ホームページに掲載するか
 *   ameblo    … "publish"=アメブロにも掲載 / "link"=アメブロからHPの記事を紹介 / "none"=載せない
 *   instagram … Instagram で扱ってよいか（商品・セール・アフィリエイト関連は常に false）
 */
export type ChannelPlan = {
  site: boolean;
  ameblo: "publish" | "link" | "none";
  instagram: boolean;
};

export type Article = ArticleMeta & { body: string };

/* ---------------------------------------------------------------- シューズ */

export type BrandId =
  | "nike"
  | "asics"
  | "newbalance"
  | "hoka"
  | "adidas"
  | "on"
  | "brooks"
  | "mizuno"
  | "saucony";

export type Brand = { id: BrandId; name: string; nameJa: string; officialUrl: string };

export type ShoePurposeId =
  | "first"
  | "easy"
  | "cushion"
  | "stability"
  | "long"
  | "marathon"
  | "speed"
  | "value";

export type ShoePurpose = {
  id: ShoePurposeId;
  /** 例: はじめての一足 */
  title: string;
  /** 悩みの言葉。例: 何を買えばいいか分からない */
  question: string;
  summary: string;
  /** 選ぶときに見るポイント */
  points: string[];
  /** よくある誤解・注意 */
  caution?: string;
};

/** 5段階の評価。根拠が「実際に履いた」か「第三者情報の調査」かを必ず区別します */
export type Rating = { score: 1 | 2 | 3 | 4 | 5 | null; basis: "worn" | "research" | null };

export type ShopLinks = {
  /** 楽天市場の検索キーワード */
  rakuten?: string;
  /** Amazon の検索キーワード */
  amazon?: string;
  /** Yahoo!ショッピングの検索キーワード */
  yahoo?: string;
  /** メーカー公式の商品ページ（確認済みのURLのみ） */
  official?: string;
};

export type Shoe = {
  slug: string;
  brand: BrandId;
  /** シリーズ名（例: NOVABLAST） */
  series: string;
  /** 世代まで特定したモデル名（例: NOVABLAST 5）。シリーズ単位の情報なら null */
  model: string | null;
  /**
   * outline … シリーズの位置づけのみ。スペック未確認（検索エンジンには登録しません）
   * review  … スペック確認済み・レビュー公開
   * draft   … 非公開
   */
  status: "outline" | "review" | "draft";
  purposes: ShoePurposeId[];
  /** 診断ツールで使う特徴タグ（メーカーの製品分類に基づく編集部の整理） */
  traits: ShoeTrait[];
  /** 一言で（例: 毎日のジョグに使いやすい万能型） */
  catch: string;
  positioning: string;
  specs: {
    priceJpy: Fact<number>;
    weightG: Fact<number> & { size?: string };
    stackHeelMm: Fact<number>;
    stackForefootMm: Fact<number>;
    dropMm: Fact<number>;
  };
  ratings: { cushion: Rating; stability: Rating; response: Rating; fit: Rating };
  bestFor: string[];
  recommendFor: string[];
  notFor: string[];
  /** 「買わなくてもよい理由」— 必須 */
  reasonsNotToBuy: string[];
  cautions: string[];
  /** 実際に履いた感想（未着用なら null） */
  worn: null | { summary: string; distanceKm?: number; period?: string; size?: string };
  /** 第三者レビュー・公式情報の調査メモ（調査前なら null） */
  research: null | { summary: string };
  similar: string[];
  links: ShopLinks;
  photo?: string;
  sources: Source[];
  checkedAt: ISODate | null;
  updatedAt: ISODate;
};

export type ShoeTrait =
  | "neutral"
  | "stability"
  | "soft"
  | "max-cushion"
  | "light"
  | "bouncy"
  | "plate"
  | "budget"
  | "wide-option";

/* ---------------------------------------------------------------- 道具 */

export type GearCategory = {
  slug: string;
  name: string;
  /** 一言で */
  catch: string;
  whatFor: string;
  /** なくても始められる？ */
  needed: "always" | "sometimes" | "later";
  needWhen: string[];
  skipWhen: string[];
  points: string[];
  cautions: string[];
  links: ShopLinks;
  relatedArticles: string[];
};

export type GearScene = {
  slug: string;
  /** 悩み・場面の言葉（例: スマートフォンだけ持って走りたい） */
  title: string;
  summary: string;
  /** おすすめする道具カテゴリーと理由 */
  picks: { gear: string; why: string }[];
  /** 買わなくてもいいもの */
  skip?: string;
  tips: string[];
  relatedArticles: string[];
};

/* ---------------------------------------------------------------- コース */

export type CourseArea = "中区" | "南区" | "東区" | "西区" | "安佐南区" | "安佐北区" | "西区・中区";

export type CourseRoute = {
  /** public/gpx/ のファイル名 */
  gpx: string;
  /** public/maps/ の地図画像 */
  /** zoom と bbox は地図画像の投影（ルートと地図を正確に重ねるため） */
  map: { src: string; width: number; height: number; zoom: number; bbox: [number, number, number, number] };
  kind: "loop" | "out-and-back" | "one-way";
  /** ルートの説明（どこからどこまで） */
  summary: string;
  /** ルートの作り方の注記 */
  note: string;
  /** ゴール地点の名前（片道のとき。周回・往復は出発地点と同じ） */
  goal?: string;
  /** 折り返し地点の名前（往復のとき） */
  turn?: string;
  /**
   * 運営者の実走記録から作ったルートで、自宅や生活圏が分からないことを確かめた日。
   * 出発・到着を公共の場所にそろえる（docs/ops/course-privacy.md）。実走済みのコースでは必須
   */
  privacyChecked?: ISODate;
};

export type Course = {
  slug: string;
  name: string;
  /** よみがな（任意） */
  kana?: string;
  area: CourseArea | string;
  /** 一言で */
  catch: string;
  /** 場所の性格を説明する文章（推測で設備や距離を書かない） */
  description: string;
  /**
   * outline  … 場所の紹介のみ
   * guide    … 出典付きの経由地案内（GPX未確認）
   * routed   … 地図データから想定ルートを作成（現地未走）
   * surveyed … 運営者が実際に走って確認
   * draft    … 非公開
   */
  status: "outline" | "guide" | "routed" | "surveyed" | "draft";
  photo?: string;
  route?: CourseRoute;
  /** 出典つきの道順（軌跡を確かめる前の案内）。出発・到着・片道を表紙に、規制と道順を本文に出す */
  itinerary?: {
    from: { name: string; note?: string };
    to: { name: string; note?: string };
    kind: "片道";
    /** 通行規制（出典の原文を引用し、確認日を添える） */
    closure?: { text: string; quote: string; source: Source };
    legs: { title: string; text: string }[];
    /** 軌跡・距離を載せていない理由など */
    notice: string;
    accessMaps: { name: string; url: string }[];
  };
  /** コースの特徴・魅力 */
  features: string[];
  /** 夏場・夜間などの注意点 */
  cautions: string[];
  /** おすすめのシューズ（用途ID と理由） */
  shoes: { purpose?: ShoePurposeId; text: string }[];
  /** 周辺の立ち寄りスポット（地図上で確認できるもの） */
  nearby: string[];
  facts: {
    start: Fact<string>;
    distanceKm: Fact<number>;
    elevationGainM: Fact<number>;
    hills: Fact<string>;
    surface: Fact<string>;
    signals: Fact<"なし" | "少ない" | "ふつう" | "多い">;
    toilets: Fact<string>;
    water: Fact<string>;
    shade: Fact<"多い" | "ところどころ" | "少ない">;
    access: Fact<string>;
    nightSafety: Fact<string>;
    bestTime: Fact<string>;
  };
  difficulty: Fact<1 | 2 | 3 | 4 | 5>;
  beginnerScore: Fact<1 | 2 | 3 | 4 | 5>;
  /** 地図検索に使う語（Googleマップで開く） */
  mapQuery: string;
  /** 地図に置く位置（ルートのないコース用。[緯度, 経度]）と、その位置の説明 */
  location?: { at: [number, number]; label: string };
  /** 編集者の視点：見出しのひとことと、短い文章（体験を書かない。体験は runReport に） */
  story?: { headline: string; text: string };
  /** 季節ごとの楽しみ方（確かめられる事実だけ。開花や紅葉の状況を断定しない） */
  seasonNotes?: Partial<Record<Season, string>>;
  /** 実際に走った感想（まだ走っていなければ null） */
  runReport: null | {
    /** 日付が分からない記録（画面に日付が写っていない）は省く */
    date?: ISODate;
    /** 走った・歩いた・どちらか分からない（記録から判断できないとき） */
    mode?: "run" | "walk" | "went";
    text: string;
    distanceKm?: number;
    /** かかった時間（記録の表示どおり。例：1時間1分43秒） */
    duration?: string;
    /** 記録した機器・アプリ（例：Apple Watch） */
    device?: string;
    /** 履いたシューズ（content/shoes.ts の slug。なければ名前） */
    shoes?: string;
    /** 運営者の感想としての、おすすめの季節・時間帯 */
    season?: string;
    /** 途中で短くできる地点 */
    shortcuts?: string[];
    /** 走ったあとに立ち寄りたい場所 */
    after?: string[];
    /** 運営者が撮った写真（content/photos.ts の ID） */
    photos?: string[];
    /** 短いエッセイ（段落は空行で区切る） */
    essay?: string;
  };
  tags: string[];
  relatedArticles: string[];
  sources: Source[];
  updatedAt: ISODate;
};

/* ---------------------------------------------------------------- カテゴリー */

export type Topic = { title: string; article?: string; note?: string };

export type CategoryInfo = {
  id: CategoryId;
  name: string;
  path: string;
  /** 一言の説明 */
  catch: string;
  intro: string;
  photo?: string;
  topics: Topic[];
};

/* ---------------------------------------------------------------- セール */

export type SaleInfo = {
  id: string;
  title: string;
  shop: string;
  url: string;
  /** 確認した日時（必須） */
  checkedAt: ISODate;
  startsAt?: ISODate;
  endsAt: ISODate;
  note?: string;
  /** 確認した個別の商品（任意）。lib/sales.ts の isShowableItem を満たすものだけ表示 */
  items?: SaleItem[];
};

/**
 * セールの個別商品。実際に確認した値だけを書く（推測しない）。
 * ポイント還元は価格に混ぜない（priceJpy は支払う金額。ポイントは pointsNote に分けて書く）。
 */
export type SaleItem = {
  /** content/shoes.ts のシリーズ slug */
  shoe: string;
  /** モデル名（世代まで。例：Fresh Foam X 880v15） */
  model: string;
  /** 型番（取り違え防止） */
  styleCode?: string;
  /** メーカー希望小売価格（税込） */
  msrpJpy: number;
  /** 販売価格（税込）。ポイントを差し引かない */
  priceJpy: number;
  color: string;
  /** 在庫を確認したサイズ（例：26.0〜27.5cm） */
  sizes: string;
  /** 足幅。New Balance のメンズは「D」（標準幅）だけを掲載する */
  width: string;
  gender: "メンズ" | "ウィメンズ" | "ユニセックス";
  /** 送料（円）。無料なら 0。未確認なら null */
  shippingJpy: number | null;
  /** ポイント還元の説明（価格とは分けて） */
  pointsNote?: string;
  shop: string;
  url: string;
  /** 確認した日時（ISO 8601。例：2026-12-20T21:30+09:00） */
  checkedAt: string;
  /** セールの終了日（わかる場合） */
  endsAt?: ISODate;
  /** この日を過ぎたら、確認し直すまで表示しない */
  verifyBy: ISODate;
  /** 確認時に在庫があったか */
  inStock: boolean;
  /** 価格の出典（販売ページなど） */
  source: string;
};
