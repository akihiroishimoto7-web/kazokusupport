import type { Course, Fact, Source } from "@/lib/types";

/**
 * 広島ランニングコース図鑑
 * ------------------------------------------------------------------
 * status
 *   outline  … 場所の紹介のみ（検索エンジンに登録しない）
 *   routed   … 地図データから想定ルートを作成。距離・累積標高はルートデータからの計算値（現地未走）
 *   surveyed … 運営者が実際に走って確認
 *
 * 想定ルートの作り方（scripts/README-routes.md も参照）
 *   ルート … OpenStreetMap の道路データを使った徒歩ルート検索（routing.openstreetmap.de）
 *   標高   … 国土地理院 標高API（主に1mメッシュ・レーザ測量）を約25mごとに取得
 *   地図   … 地理院タイル（淡色地図）の配色を置き換え、ルート・距離・方位・縮尺を描いて作成（scripts/routes/render_modern.py）
 *   距離・累積標高は public/gpx/ のGPXから画面表示時に自動計算されます（3m未満の上下は数えません）
 *
 * トイレ・駅や電停は OpenStreetMap に登録されている情報です（2026年11月22日確認）。
 * 設置場所・利用時間・通行制限は変わることがあるため、すべて「現地確認が必要」としています。
 */

const CHECKED = "2026-11-22";

const OSM: Source = { title: "OpenStreetMap", url: "https://www.openstreetmap.org/", publisher: "OpenStreetMap contributors", checkedAt: CHECKED };
const ROUTER: Source = {
  title: "OpenStreetMap 徒歩ルート検索（FOSSGIS routing）",
  url: "https://routing.openstreetmap.de/",
  publisher: "FOSSGIS e.V.",
  checkedAt: CHECKED,
};
const GSI_DEM: Source = {
  title: "標高API",
  url: "https://maps.gsi.go.jp/development/elevation_s.html",
  publisher: "国土地理院",
  checkedAt: CHECKED,
};
const GSI_TILE: Source = {
  title: "地理院タイル（淡色地図）",
  url: "https://maps.gsi.go.jp/development/ichiran.html",
  publisher: "国土地理院",
  checkedAt: CHECKED,
};
const ROUTE_SOURCES = [ROUTER, GSI_DEM, GSI_TILE, OSM];
const USHI_GUIDE: Source = {
  title: "ハイキングコースの紹介（東区）",
  url: "https://www.city.hiroshima.lg.jp/higashiku/machi/1027611/1007241.html",
  publisher: "広島市 東区役所",
  checkedAt: "2026-12-05",
};
const USHI_PDF = "https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/007/241";
const ushiMap = (file: string, title: string): Source => ({ title, url: `${USHI_PDF}/${file}`, publisher: "広島市 東区役所", checkedAt: "2026-12-05" });
const USHI_SPORTS = ushiMap("140397.pdf", "牛田山 東区スポーツセンター口（登山口の案内図）");
const USHI_YAMANE = ushiMap("140409.pdf", "尾長山 山根口（登山口の案内図）");
const USHI_TENJIN_W = ushiMap("140396.pdf", "二葉山 天神峠西口（登山口の案内図）");
const USHI_TOSHOGU = ushiMap("140394.pdf", "二葉山 東照宮口（登山口の案内図）");

const unknown = <T,>(note?: string): Fact<T> => ({ value: null, verified: false, ...(note ? { note } : {}) });
const onSite = <T,>(): Fact<T> => unknown<T>("現地確認が必要です");
const fromOsm = (value: string, note = "OpenStreetMap の登録情報です。現地確認が必要です"): Fact<string> => ({
  value,
  verified: false,
  source: OSM,
  note,
});
const fromRoute = <T,>(value: T, note = "想定ルートのデータからの計算値・目安です（現地未走）"): Fact<T> => ({
  value,
  verified: false,
  source: ROUTER,
  note,
});

const SUMMER = "夏は早朝か日没後に。熱中症警戒アラートが出ている日は走らない判断も大切です。";
const NIGHT_RIVER = "夜は川沿いの暗い区間に注意。明るい色の服と反射材、ライトを。";
const ROUTE_NOTE =
  "OpenStreetMap の道路データで作った想定ルートです。運営者はまだこのルートを走っていません。工事や通行止めで通れないことがあります。";

/** 地図画像の作成条件（scripts/routes/routes.py の出力）。ルートを地図に正確に重ねるために使います */
const MAPS: Record<string, { zoom: number; bbox: [number, number, number, number]; width: number; height: number }> = {
  "chuo-park": { zoom: 17, bbox: [34.399236, 132.456911, 34.405146, 132.462114], width: 1600, height: 1200 },
  hijiyama: { zoom: 17, bbox: [34.382034, 132.47043, 34.386982, 132.473386], width: 1600, height: 1200 },
  "otagawa-riverside": { zoom: 16, bbox: [34.396248, 132.450921, 34.407724, 132.458223], width: 1600, height: 1200 },
  "peace-park": { zoom: 17, bbox: [34.390235, 132.448648, 34.396293, 132.454865], width: 1600, height: 1200 },
  "riverside-run": { zoom: 15, bbox: [34.37527, 132.451883, 34.40699, 132.471173], width: 1200, height: 1600 },
  "terayama-park": { zoom: 17, bbox: [34.511187, 132.510144, 34.515475, 132.517134], width: 1600, height: 1200 },
  "ujina-minato-park": { zoom: 17, bbox: [34.351847, 132.453463, 34.354336, 132.460358], width: 1600, height: 1200 },
  ushitayama: { zoom: 16, bbox: [34.416482, 132.464507, 34.423202, 132.48553], width: 1600, height: 1200 },
  // 運営者が通った道（簡潔な地図。scripts/routes/render_modern.py の SIMPLE）
  "motoyasu-ujina": { zoom: 14, bbox: [34.340517, 132.448795, 34.39579, 132.463124], width: 748, height: 998 },
  "miyuki-gion": { zoom: 14, bbox: [34.37452, 132.450751, 34.424388, 132.464755], width: 675, height: 901 },
  "kawa-meguri": { zoom: 14, bbox: [34.373104, 132.450736, 34.414932, 132.471252], width: 566, height: 755 },
};
const map = (slug: string) => ({ src: `/maps/${slug}.webp`, ...MAPS[slug]! });

/** 運営者が通った道：記録アプリの画面をもとに、地図データの道に沿って線を起こしたもの */
const TRACED_NOTE =
  "運営者が実際に通った道です。線は記録アプリの画面をもとに、OpenStreetMap の道に沿って起こした目安で、細かな道筋や距離は記録と少し違います。";
const traced = <T,>(value: T, note = "記録の画面をもとに起こした線からの計算値・目安です"): Fact<T> => ({
  value,
  verified: false,
  source: ROUTER,
  note,
});
const editorial = (value: 1 | 2 | 3 | 4 | 5): Fact<1 | 2 | 3 | 4 | 5> => ({ value, verified: false, note: "運営者が通った距離と道からの目安です" });
const OPERATOR_CHECKED = "2026-12-20";

export const courses: Course[] = [
  /* ------------------------------------------------------------ 0. リバーサイドラン */
  {
    slug: "riverside-run",
    name: "広島リバーサイドラン",
    kana: "ひろしま りばーさいどらん",
    area: "中区・南区・東区",
    catch: "川をつないで、街をひとめぐり",
    description:
      "原爆ドームのそばの相生橋から、元安川を南へ。京橋川を北へさかのぼり、白島のあたりから太田川（本川）沿いを下って戻ってくる、約10kmの周回です。デルタの街・広島の川を、ぐるりとつないで走ります。地図データ上の高低差はほとんどありません。長い距離に慣れてきた人の、週末のロング走に。",
    status: "routed",
    photo: "own-dome-night",
    route: {
      gpx: "riverside-run.gpx",
      map: map("riverside-run"),
      kind: "loop",
      summary: "相生橋 → 元安川 → 京橋川 → 太田川（本川）→ 相生橋",
      note: `${ROUTE_NOTE} 川と川のあいだは一般の道路を通ります。信号や交通量に注意してください。`,
    },
    features: [
      "元安川・京橋川・太田川、三つの川をつなぐ周回",
      "原爆ドーム、平和記念公園、広島城の近くを通ります",
      "ほぼ平らで、長い距離を一定のペースで走る練習に",
      "途中の橋で曲がれば、距離を短くすることもできます",
    ],
    cautions: [
      SUMMER,
      NIGHT_RIVER,
      "川と川をつなぐ区間は一般の道路です。信号と車に注意してください。",
      "約10kmあります。水分を持つか、途中で買える場所を確かめておきましょう。",
    ],
    shoes: [
      { purpose: "long", text: "10km前後を走るなら、後半も脚を守ってくれるクッションのあるシューズを。" },
      { purpose: "easy", text: "ゆっくり一周するなら、毎日のジョグ用で十分です。" },
    ],
    nearby: ["原爆ドーム", "平和記念公園", "京橋川沿いのオープンカフェ", "広島城"],
    facts: {
      start: fromRoute("相生橋（原爆ドームのそば）"),
      distanceKm: fromRoute(10.1),
      elevationGainM: fromRoute(4),
      hills: fromRoute("ほぼ平ら"),
      surface: onSite(),
      signals: { value: "ふつう", verified: false, source: ROUTER, note: "川と川をつなぐ区間で信号を渡ります（地図データからの判断。現地確認が必要です）" },
      toilets: fromOsm("ルート周辺に複数の登録あり"),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("広島電鉄「原爆ドーム前」電停など"),
      nightSafety: onSite(),
      bestTime: { value: "早朝", verified: false, note: "人や車の少ない時間帯がおすすめです" },
    },
    difficulty: fromRoute<1 | 2 | 3 | 4 | 5>(3),
    beginnerScore: fromRoute<1 | 2 | 3 | 4 | 5>(3),
    mapQuery: "相生橋 広島市中区",
    runReport: null,
    tags: ["川沿い", "平坦", "周回", "ロング"],
    relatedArticles: ["hiroshima-courses-compared"],
    sources: ROUTE_SOURCES,
    updatedAt: "2026-11-23",
  },
  /* ------------------------------------------------------------ 1. 太田川 */
  {
    slug: "otagawa-riverside",
    name: "太田川河川敷（基町の川沿い）",
    kana: "おおたがわ かせんじき",
    area: "中区",
    catch: "街の真ん中で、川と並んで走る",
    description:
      "広島の中心部を流れる太田川（本川）の東岸、基町の川沿いをたどるルートです。原爆ドームのそばの相生橋から、空鞘橋の先、三篠橋までを往復します。地図上ではほとんど高低差がなく、街なかにいながら長く信号を気にせず走れる区間があるのが魅力です。",
    status: "routed",
    story: { headline: "考えごとを、川に流す。", text: "街の真ん中で、川と同じ向きに走る。橋から橋へ、信号を気にせず進める区間があるので、ペースのことも、考えごとも、少しずつ川に預けていけます。" },
    photo: "motomachi-riverside-path",
    route: {
      gpx: "otagawa-riverside.gpx",
      map: map("otagawa-riverside"),
      kind: "out-and-back",
      summary: "相生橋 → 空鞘橋 → 三篠橋で折り返し",
      note: ROUTE_NOTE,
      turn: "三篠橋",
    },
    features: [
      "川を左右に見ながら走れる、ほぼ平らなルート",
      "基町河川公園など、川沿いの緑地を通ります",
      "橋ごとに折り返せるので、距離を自分で調整しやすい",
    ],
    cautions: [SUMMER, NIGHT_RIVER, "散歩や自転車の人も多い道です。すれ違うときはペースを落として。"],
    shoes: [
      { purpose: "first", text: "舗装された平らな道が中心なので、はじめての一足で十分走れます。" },
      { purpose: "easy", text: "長めに往復するなら、着地のやわらかいジョグ用シューズが楽です。" },
    ],
    nearby: ["原爆ドーム（相生橋のたもと）", "広島城", "中央公園"],
    facts: {
      start: fromRoute("相生橋（原爆ドームのそば）", "想定ルートの出発点です"),
      distanceKm: fromRoute(3.9),
      elevationGainM: fromRoute(11),
      hills: fromRoute("ほぼ平ら"),
      surface: onSite(),
      signals: onSite(),
      toilets: fromOsm("ルート周辺に複数の登録あり"),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("広島電鉄「原爆ドーム前」電停、アストラムライン「城北」駅などが近く"),
      nightSafety: onSite(),
      bestTime: { value: "早朝・夕方", verified: false, note: "一般的な目安です。夏は日中を避けてください" },
    },
    difficulty: fromRoute<1 | 2 | 3 | 4 | 5>(2),
    beginnerScore: fromRoute<1 | 2 | 3 | 4 | 5>(5),
    mapQuery: "基町河川公園 広島市",
    runReport: null,
    tags: ["川沿い", "平坦", "街なか"],
    relatedArticles: ["hiroshima-where-to-start", "start-first-month"],
    sources: ROUTE_SOURCES,
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ 2. 宇品 */
  {
    slug: "ujina-minato-park",
    name: "宇品・広島みなと公園",
    kana: "うじな・ひろしまみなとこうえん",
    area: "南区",
    catch: "潮の香りと、瀬戸内の島影",
    description:
      "広島港（宇品）の旅客ターミナルと、その隣の広島みなと公園をめぐる短い周回です。川沿いとは違う、開けた海の景色が魅力。1周は短めなので、慣れてきたら周回を重ねたり、港の周辺へ足を延ばしたりして距離を調整できます。",
    status: "routed",
    photo: "hiroshima-port-ujina",
    route: {
      gpx: "ujina-minato-park.gpx",
      map: map("ujina-minato-park"),
      kind: "loop",
      summary: "元宇品口電停 → 広島みなと公園 → 旅客ターミナル → 元宇品口",
      note: ROUTE_NOTE,
    },
    features: ["海を見ながら走れる、ほぼ平らな周回", "電停から近く、公共交通で行きやすい", "1周が短いので、はじめての「続けて走る」練習に"],
    cautions: [SUMMER, "海辺は風が強い日があります。冬は体感温度が下がるので一枚多めに。", "港の車や歩行者の動きに注意してください。"],
    shoes: [{ purpose: "first", text: "平らで短い周回。はじめての一足で十分です。" }],
    nearby: ["広島港宇品旅客ターミナル", "元宇品（ルートの南側の緑の丘）"],
    facts: {
      start: fromRoute("広島電鉄「元宇品口」電停付近"),
      distanceKm: fromRoute(1.7),
      elevationGainM: fromRoute(0),
      hills: fromRoute("ほぼ平ら"),
      surface: onSite(),
      signals: onSite(),
      toilets: fromOsm("ルート周辺に登録あり"),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("広島電鉄「広島港」電停・「元宇品口」電停"),
      nightSafety: onSite(),
      bestTime: { value: "早朝・夕方", verified: false, note: "一般的な目安です" },
    },
    difficulty: fromRoute<1 | 2 | 3 | 4 | 5>(1),
    beginnerScore: fromRoute<1 | 2 | 3 | 4 | 5>(5),
    mapQuery: "広島みなと公園",
    runReport: null,
    tags: ["海沿い", "平坦", "短い周回"],
    relatedArticles: ["hiroshima-where-to-start"],
    sources: ROUTE_SOURCES,
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ 3. 牛田山 */
  {
    slug: "ushitayama",
    name: "牛田山トレイル",
    kana: "うしたやま",
    area: "東区",
    catch: "山をつないで、広島駅へ",
    description:
      "牛田総合公園の奥から山に入り、見立山、神田山、牛田山、尾長山と尾根をたどります。尾長山からは山根口へ下り、街の道を少し歩いて天神峠西口から二葉山へ。広島東照宮の横に下りれば、広島駅の新幹線口はすぐそこです。山を越えて駅に着く、片道のトレイルです。",
    status: "guide",
    location: { at: [34.42274, 132.48552], label: "牛田山の山頂（OpenStreetMap）" },
    story: { headline: "街のすぐそばにある、静けさ。", text: "広島駅から近い住宅地の奥に、尾根の道が続いています。五つの山をつなぎ、最後は駅へ下りてくる。街と山の近さが、この街らしさです。" },
    photo: "ushitayama-view",
    itinerary: {
      from: { name: "東区スポーツセンター口", note: "アストラムライン 牛田駅から" },
      to: { name: "広島駅 新幹線口", note: "広島東照宮から" },
      kind: "片道",
      closure: {
        text: "尾長山から天神峠東口へ直接下りる道は、通れません。尾長山からは山根口へ下り、街の道を通って天神峠西口から二葉山に入ります。山根口は終点ではなく、迂回のための経由地です。",
        quote: "現在、天神峠東口から尾長山までのコースは、安全性の観点から通行できません。",
        source: USHI_GUIDE,
      },
      legs: [
        {
          title: "牛田駅 → 東区スポーツセンター口",
          text: "アストラムラインの牛田駅から、東区スポーツセンター前を通って牛田総合公園へ。バラ園の脇を上った先が、東区スポーツセンター口です。登山口で道は南（見立山）と北（牛田山）に分かれます。",
        },
        {
          title: "見立山 → 神田山 → 牛田山",
          text: "まず南の見立山へ。神田山を経て、牛田山の山頂へ向かいます。広島市のハイキング行事（健脚・縦走コース）も、この順にたどっています。",
        },
        {
          title: "牛田山 → 尾長山 → 山根口",
          text: "尾根を南へ進んで尾長山へ。山頂からは山根口（山根第三公園のそば）へ下ります。天神峠東口へ向かう道には入りません。",
        },
        {
          title: "山根口 → 天神峠西口（街の道）",
          text: "山根口からは、いったん市街地の道を歩きます。天神峠西口は、天神峠の分かれ道のそば、天神公園の近くです。道は、広島市の「尾長山 山根口」と「二葉山 天神峠西口」の案内図で確かめてください。車と歩行者を優先して。",
        },
        {
          title: "天神峠西口 → 二葉山 → 東照宮口",
          text: "天神峠西口から二葉山へ。山頂の近くには平和塔（仏舎利塔）があります。東照宮口へは、金光稲荷神社の石段と急な坂を下ります。石段と坂は走らずに。",
        },
        {
          title: "広島東照宮 → 広島駅 新幹線口",
          text: "広島東照宮の横から、二葉の里 歴史の散歩道を抜けて二葉通りへ。ペデストリアンデッキを渡ると、JR広島駅の新幹線口です。",
        },
      ],
      notice:
        "距離・累積標高・地図上のルート線・GPX は、まだ載せていません。通れる道に沿った軌跡を確かめられたら、地図と高低図とあわせて掲載します。それまでは、広島市の登山口の案内図と現地の標識を頼りにしてください。",
      accessMaps: [
        { name: "牛田山 東区スポーツセンター口", url: `${USHI_PDF}/140397.pdf` },
        { name: "尾長山 山根口", url: `${USHI_PDF}/140409.pdf` },
        { name: "二葉山 天神峠西口", url: `${USHI_PDF}/140396.pdf` },
        { name: "二葉山 東照宮口", url: `${USHI_PDF}/140394.pdf` },
        { name: "牛田山ハイキングコースマップ（全体図）", url: `${USHI_PDF}/139149.jpg` },
        { name: "尾長・矢賀地区ハイキングコースマップ（全体図）", url: `${USHI_PDF}/139148.jpg` },
      ],
    },
    features: [
      "牛田の住宅地から山に入り、尾根をたどって広島駅に着く片道",
      "見立山・神田山・牛田山・尾長山・二葉山と、五つの山をつなぐ",
      "山道、街の道、神社の石段が、ひとつの行程に入っている",
    ],
    cautions: [
      "尾長山から天神峠東口への道は通れません（広島市の案内）。山根口へ下ってください。",
      "山道の下りと石段は、走らずに歩いてください。雨のあとは滑りやすくなります。",
      "明るいうちに広島駅へ着ける時間に出発してください。",
      "街の道を歩く区間があります。車と歩行者を優先し、信号と標識に従ってください。",
      "給水できる場所は確かめていません。水は出発前に用意してください。",
      "ひとりで入るときは、行き先と帰る時間を家族に伝えておくと安心です。",
    ],
    shoes: [{ text: "土の山道の下りと石段があります。履き慣れた、靴底に溝のあるシューズを。" }],
    nearby: ["牛田総合公園のバラ園", "二葉山の平和塔（仏舎利塔）", "広島東照宮"],
    facts: {
      start: { value: "東区スポーツセンター口（アストラムライン 牛田駅から）", verified: true, source: USHI_SPORTS },
      distanceKm: unknown("通れる道に沿った軌跡を確かめてから掲載します"),
      elevationGainM: unknown("通れる道に沿った軌跡を確かめてから掲載します"),
      hills: { value: "山道の上り下り。東照宮口に石段と急坂", verified: true, source: USHI_TOSHOGU },
      surface: { value: "山道・街の道・石段", verified: true, source: USHI_YAMANE, note: "広島市の登山口の案内図による" },
      signals: unknown("街の道の区間（山根口〜天神峠西口、二葉通り）で信号を渡ります。数は確かめていません"),
      toilets: { value: "牛田総合公園にあり（その先は未確認）", verified: true, source: USHI_SPORTS },
      water: onSite(),
      shade: onSite(),
      access: { value: "出発：アストラムライン 牛田駅／到着：JR広島駅 新幹線口", verified: true, source: USHI_TOSHOGU },
      nightSafety: { value: "夜間は避ける", verified: false, note: "山道を含むため、明るい時間帯に" },
      bestTime: { value: "朝〜昼", verified: false, note: "広島駅に着くまで明るさに余裕のある時間に" },
    },
    difficulty: unknown("軌跡を確かめてから評価します"),
    beginnerScore: unknown(),
    mapQuery: "東区スポーツセンター口 牛田山 広島",
    runReport: null,
    tags: ["山", "坂道", "縦走", "片道"],
    relatedArticles: [],
    sources: [
      USHI_GUIDE,
      USHI_SPORTS,
      USHI_YAMANE,
      USHI_TENJIN_W,
      USHI_TOSHOGU,
      {
        title: "エキキタコース前半の巡視（2025年3月。天神峠東口の通行止めと、山根口への迂回）",
        url: "https://hiroshima-wangantrail.jp/reports/10533/",
        publisher: "広島湾岸トレイル",
        checkedAt: "2026-12-05",
      },
    ],
    updatedAt: "2026-12-05",
  },
  /* ------------------------------------------------------------ 4. 広島城 */
  {
    slug: "chuo-park",
    name: "広島城・中央公園",
    kana: "ひろしまじょう・ちゅうおうこうえん",
    area: "中区",
    catch: "お堀の水面に、石垣が映る",
    description:
      "広島城のお堀の外側をぐるりと一周し、西側は中央公園の中を通るルートです。1周約1.9km、地図データ上は高低差がほとんどありません。石垣と水面、季節の木々。街の中心とは思えない静けさのなかを走れます。",
    status: "routed",
    photo: "castle-west-moat",
    route: {
      gpx: "chuo-park.gpx",
      map: map("chuo-park"),
      kind: "loop",
      summary: "広島城のお堀の外周（西側は中央公園内）を1周",
      note: ROUTE_NOTE,
    },
    features: ["1周約1.9kmの、わかりやすい周回", "お堀と石垣を眺めながら走れる", "周回数で距離を調整しやすい"],
    cautions: [SUMMER, "観光の人も多い場所です。お城の周辺では歩く人を優先して。", "試合やイベントの日は中央公園周辺が混み合います。"],
    shoes: [
      { purpose: "first", text: "平らな周回なので、はじめての一足で十分です。" },
      { purpose: "easy", text: "何周も重ねるなら、クッションのあるジョグ用を。" },
    ],
    nearby: ["広島城", "広島護国神社", "中央公園", "エディオンピースウイング広島"],
    facts: {
      start: fromRoute("広島城の北側（城北付近）"),
      distanceKm: fromRoute(1.9),
      elevationGainM: fromRoute(0, "3m以上の上り下りはルートデータ上ありません（現地未走）"),
      hills: fromRoute("ほぼ平ら"),
      surface: onSite(),
      signals: onSite(),
      toilets: fromOsm("ルート周辺に複数の登録あり"),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("アストラムライン「城北」駅、広島電鉄「紙屋町」電停などが近く"),
      nightSafety: onSite(),
      bestTime: { value: "早朝・夕方", verified: false, note: "一般的な目安です" },
    },
    difficulty: fromRoute<1 | 2 | 3 | 4 | 5>(1),
    beginnerScore: fromRoute<1 | 2 | 3 | 4 | 5>(5),
    mapQuery: "広島城",
    runReport: null,
    tags: ["お城", "公園", "平坦", "周回"],
    relatedArticles: ["hiroshima-where-to-start"],
    sources: ROUTE_SOURCES,
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ 5. 平和記念公園 */
  {
    slug: "peace-park",
    name: "平和記念公園周辺",
    kana: "へいわきねんこうえん",
    area: "中区",
    catch: "祈りの場所の、静かな川辺",
    description:
      "元安川と本川にはさまれた平和記念公園のまわりを、川沿いと平和大通りでつなぐ約2kmの周回です。ここは慰霊の場でもあります。公園内では周囲の方への配慮を忘れず、式典や行事のある日は走るのを控えるなど、場所への敬意を大切にしてください。",
    status: "routed",
    story: { headline: "朝の街を、ゆっくりと。", text: "人の少ない早朝に、二つの川のあいだを一周。ここは祈りの場所でもあります。速さを忘れて、ゆっくり走るのが似合う道です。" },
    photo: "own-dome-night",
    route: {
      gpx: "peace-park.gpx",
      map: map("peace-park"),
      kind: "loop",
      summary: "相生橋 → 元安川沿い → 平和大橋 → 西平和大橋 → 本川沿い → 相生橋",
      note: ROUTE_NOTE,
    },
    features: ["二つの川を感じながら走る、平らな周回", "平和大通りの広い歩道を通ります", "電停から近く、出発しやすい"],
    cautions: [
      "慰霊の場です。公園内では静かに、走るペースを落として。",
      "8月6日をはじめ、式典や行事の日程は広島市の公式情報で確認してください。",
      "観光客の多い時間帯は避け、早朝がおすすめです。",
      SUMMER,
    ],
    shoes: [{ purpose: "first", text: "平らな舗装路が中心。はじめての一足で十分です。" }],
    nearby: ["原爆ドーム", "平和記念公園", "平和記念資料館"],
    facts: {
      start: fromRoute("相生橋（原爆ドームのそば）"),
      distanceKm: fromRoute(2.0),
      elevationGainM: fromRoute(3),
      hills: fromRoute("ほぼ平ら"),
      surface: onSite(),
      signals: onSite(),
      toilets: fromOsm("ルート周辺に複数の登録あり"),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("広島電鉄「原爆ドーム前」「本川町」「袋町」電停など"),
      nightSafety: onSite(),
      bestTime: { value: "早朝", verified: false, note: "観光客の少ない時間帯がおすすめです" },
    },
    difficulty: fromRoute<1 | 2 | 3 | 4 | 5>(1),
    beginnerScore: fromRoute<1 | 2 | 3 | 4 | 5>(4),
    mapQuery: "平和記念公園 広島",
    runReport: null,
    tags: ["川沿い", "平坦", "街なか"],
    relatedArticles: [],
    sources: [...ROUTE_SOURCES, { title: "平和記念式典などの行事予定", url: "https://www.city.hiroshima.lg.jp/", publisher: "広島市", checkedAt: CHECKED }],
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ 6. 寺山公園 */
  {
    slug: "terayama-park",
    name: "寺山公園（可部）",
    kana: "てらやまこうえん",
    area: "安佐北区",
    catch: "駅から、小さな山の公園へ",
    description:
      "JR可部駅から、東側の寺山公園へ上る片道約1.2kmのルートです。地図データ上の上りは約56m。短い距離で坂道の練習ができます。なお、OpenStreetMap 上の「寺山公園」は安佐北区可部にあり、高陽地区のコースは別に調査しています。",
    status: "routed",
    route: {
      gpx: "terayama-park.gpx",
      map: map("terayama-park"),
      kind: "one-way",
      summary: "JR可部駅 → 寺山公園（片道）",
      note: ROUTE_NOTE,
      goal: "寺山公園",
    },
    features: ["駅から近い、短い上り坂", "坂道に慣れるための練習に", "可部の街並みを見下ろせる位置へ"],
    cautions: ["上り坂を含みます。最初は歩いて上ってもかまいません。", "暗くなる前に下りましょう。", SUMMER],
    shoes: [{ purpose: "first", text: "舗装路が中心と見られます。足に合ったジョグ用シューズで。" }],
    nearby: ["JR可部駅"],
    facts: {
      start: fromRoute("JR可部駅"),
      distanceKm: fromRoute(1.2, "片道の計算値です（現地未走）"),
      elevationGainM: fromRoute(56, "片道の計算値です（現地未走）"),
      hills: fromRoute("上り坂が続く"),
      surface: onSite(),
      signals: onSite(),
      toilets: fromOsm("ルート周辺に登録あり"),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("JR可部線「可部」駅"),
      nightSafety: onSite(),
      bestTime: { value: "朝〜夕方", verified: false, note: "明るい時間帯がおすすめです" },
    },
    difficulty: fromRoute<1 | 2 | 3 | 4 | 5>(3),
    beginnerScore: fromRoute<1 | 2 | 3 | 4 | 5>(3),
    mapQuery: "寺山公園 広島市安佐北区可部",
    runReport: null,
    tags: ["坂道", "公園", "駅から近い"],
    relatedArticles: [],
    sources: ROUTE_SOURCES,
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ 7. 比治山 */
  {
    slug: "hijiyama",
    name: "比治山公園",
    kana: "ひじやまこうえん",
    area: "南区",
    catch: "街なかの小さな山で、坂を楽しむ",
    description:
      "比治山下電停から比治山公園に上り、公園の中を巡って戻る約2.2kmの周回です。地図データ上の上りは約66m。市街地のすぐそばで、ほどよい坂道と緑を楽しめます。公園内には広島市現代美術館があります。",
    status: "routed",
    story: { headline: "少しだけ、坂に挑む日。", text: "街なかの小さな山で、約2kmの周回。上りは約66m（地図データから）。坂道の練習を、無理のない距離で始められます。" },
    route: {
      gpx: "hijiyama.gpx",
      map: map("hijiyama"),
      kind: "loop",
      summary: "比治山下電停 → 現代美術館 → 公園の南側 → 比治山下電停",
      note: ROUTE_NOTE,
    },
    features: ["電停から歩いてすぐの坂道コース", "緑の多い公園の中を走れる", "短い距離で、坂の上り下りを練習できる"],
    cautions: ["坂道を含みます。下りはスピードを出しすぎないように。", "公園内は散歩の人も多い場所です。", SUMMER],
    shoes: [
      { purpose: "cushion", text: "下り坂の衝撃をやわらげたいなら、クッションのあるシューズを。" },
      { purpose: "first", text: "距離は短め。はじめての一足でも楽しめます。" },
    ],
    nearby: ["広島市現代美術館", "比治山公園"],
    facts: {
      start: fromRoute("広島電鉄「比治山下」電停"),
      distanceKm: fromRoute(2.2),
      elevationGainM: fromRoute(66),
      hills: fromRoute("上り下りあり"),
      surface: onSite(),
      signals: onSite(),
      toilets: fromOsm("公園内に複数の登録あり"),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("広島電鉄「比治山下」電停"),
      nightSafety: onSite(),
      bestTime: { value: "朝〜夕方", verified: false, note: "一般的な目安です" },
    },
    difficulty: fromRoute<1 | 2 | 3 | 4 | 5>(3),
    beginnerScore: fromRoute<1 | 2 | 3 | 4 | 5>(3),
    mapQuery: "比治山公園",
    runReport: null,
    tags: ["公園", "坂道", "街なか"],
    relatedArticles: [],
    sources: ROUTE_SOURCES,
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ 8. 瀬野川 */
  {
    slug: "senogawa",
    name: "瀬野川河川敷",
    kana: "せのがわ かせんじき",
    area: "安芸区",
    catch: "東部の川沿いを、のびやかに",
    description:
      "市の東部、安芸区を流れる瀬野川の川沿いです。地図データで想定ルートを作りましたが、道が川沿いをたどっているかを確認できなかったため、ルートの掲載を見送っています。実際に走って確かめてから掲載します。",
    status: "outline",
    features: [],
    cautions: [SUMMER],
    shoes: [],
    nearby: [],
    facts: {
      start: onSite(),
      distanceKm: unknown(),
      elevationGainM: unknown(),
      hills: unknown(),
      surface: onSite(),
      signals: onSite(),
      toilets: onSite(),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("JR山陽本線「中野東」駅・「瀬野」駅が流域の近くにあります"),
      nightSafety: onSite(),
      bestTime: unknown(),
    },
    difficulty: unknown(),
    beginnerScore: unknown(),
    mapQuery: "瀬野川 広島市安芸区",
    runReport: null,
    tags: ["川沿い", "調査中"],
    relatedArticles: [],
    sources: [OSM],
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ そのほか */
  {
    slug: "peace-wing",
    name: "エディオンピースウイング広島周辺",
    kana: "えでぃおんぴーすういんぐひろしま",
    area: "中区",
    catch: "新しいスタジアムと、川沿いの道",
    description:
      "中央公園の一角にあるサッカースタジアムの周辺です。すぐそばを川が流れ、川沿いの道とあわせて走ることができます。広島城・中央公園の周回や、太田川の川沿いのルートと組み合わせるのもおすすめです。試合やイベントのある日は人が多くなります。",
    status: "outline",
    location: { at: [34.4015, 132.45458], label: "エディオンピースウイング広島（OpenStreetMap）" },
    photo: "own-stadium-lawn",
    features: ["広島城・中央公園、太田川の川沿いのルートと組み合わせやすい"],
    cautions: ["試合・イベント開催日は混雑します。開催日程は公式情報で確認してください。"],
    shoes: [],
    nearby: ["中央公園", "広島城"],
    facts: {
      start: onSite(),
      distanceKm: unknown(),
      elevationGainM: unknown(),
      hills: unknown(),
      surface: onSite(),
      signals: onSite(),
      toilets: onSite(),
      water: onSite(),
      shade: onSite(),
      access: onSite(),
      nightSafety: onSite(),
      bestTime: unknown("試合・イベント開催日は混雑が予想されます"),
    },
    difficulty: unknown(),
    beginnerScore: unknown(),
    mapQuery: "エディオンピースウイング広島",
    runReport: null,
    tags: ["スタジアム", "街なか"],
    relatedArticles: [],
    sources: [],
    updatedAt: CHECKED,
  },
  /* ------------------------------------------------------------ 運営者が通った道 1. 元安川から宇品灯台へ */
  {
    slug: "motoyasu-ujina",
    name: "元安川から宇品灯台へ",
    kana: "もとやすがわから うじなとうだいへ",
    area: "中区・南区",
    catch: "川をくだって、海の先の灯台まで",
    description:
      "原爆ドームのそばから、元安川に沿って南へ。南千田橋で向こう岸へ渡り、宇品の街を抜けて広島港へ出ます。最後は元宇品の島をたどって、先端の宇品灯台まで。川が少しずつ海に変わっていく、片道のコースです。帰りは広島港から路面電車で街へ戻れます。",
    status: "surveyed",
    story: { headline: "海が見えるところまで。", text: "原爆ドームのそばから、川の流れと同じ向きに南へ。街の音が少しずつ遠のいて、最後に島の先の灯台に着きます。行き先が決まっている片道は、それだけで小さな旅になります。" },
    route: {
      gpx: "motoyasu-ujina.gpx",
      map: map("motoyasu-ujina"),
      kind: "one-way",
      summary: "相生橋 → 元安川（西岸）→ 南千田橋 → 元安川（東岸）→ 広島港 → 元宇品 → 宇品灯台",
      note: TRACED_NOTE,
      goal: "宇品灯台（元宇品）",
      privacyChecked: "2026-12-20",
    },
    features: [
      "街の真ん中から、海の灯台まで。景色の変わり方を味わえる片道",
      "前半は元安川に沿って、平和記念公園の横を通ります",
      "終わりの元宇品は、街なかとは違う、島の道",
    ],
    cautions: [
      SUMMER,
      NIGHT_RIVER,
      "片道です。帰り道（路面電車やバス）を確かめてから出発してください。",
      "宇品の街を抜ける区間は一般の道路です。信号と車に注意してください。",
    ],
    shoes: [
      { purpose: "easy", text: "8km前後をゆっくり。毎日のジョグ用のシューズで十分です。" },
      { purpose: "long", text: "距離に慣れていない人は、クッションのあるシューズが後半を楽にします。" },
    ],
    nearby: ["原爆ドーム", "平和記念公園", "広島港（宇品旅客ターミナル）", "元宇品", "宇品灯台"],
    facts: {
      start: fromOsm("相生橋のたもと（原爆ドームのそば）"),
      distanceKm: traced(8.0),
      elevationGainM: traced(62),
      hills: traced("川沿いはほぼ平ら。元宇品に上り下り"),
      surface: onSite(),
      signals: { value: "ふつう", verified: false, note: "宇品の街を抜ける区間で信号を渡ります（現地確認が必要です）" },
      toilets: onSite(),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("出発：広島電鉄「原爆ドーム前」電停／帰り：広島電鉄「元宇品口」「広島港」電停"),
      nightSafety: onSite(),
      bestTime: { value: "朝", verified: false, note: "海の景色が見える明るい時間に" },
    },
    difficulty: editorial(2),
    beginnerScore: editorial(3),
    mapQuery: "宇品灯台 広島",
    runReport: {
      mode: "went",
      text: "記録アプリの画面から。上りの高低差は 61m でした（記録の値）。全体の距離は、画面に写っていなかったため未確認です。",
    },
    tags: ["川沿い", "海", "片道"],
    relatedArticles: [],
    sources: ROUTE_SOURCES,
    updatedAt: OPERATOR_CHECKED,
  },
  /* ------------------------------------------------------------ 運営者が通った道 2. 御幸橋から太田川をさかのぼる */
  {
    slug: "miyuki-gion",
    name: "御幸橋から、太田川をさかのぼる",
    kana: "みゆきばしから おおたがわをさかのぼる",
    area: "中区・南区・東区",
    catch: "街を抜けて、川の上流へ",
    description:
      "御幸橋から西へ。元安川に出たら、川に沿って北へ向かいます。原爆ドームの先で基町の川沿いへ入り、三篠橋を過ぎたら白島から牛田へ。太田川（旧太田川）の東の岸を、大芝水門までさかのぼる片道です。川の幅がだんだん広くなっていくのを感じながら走れます。",
    status: "surveyed",
    route: {
      gpx: "miyuki-gion.gpx",
      map: map("miyuki-gion"),
      kind: "one-way",
      summary: "御幸橋 → 元安川（東岸）→ 原爆ドーム → 基町の川沿い → 三篠橋 → 白島・牛田の川沿い → 大芝水門",
      note: TRACED_NOTE,
      goal: "大芝水門（国道54号）",
      privacyChecked: "2026-12-20",
    },
    features: [
      "元安川、本川、旧太田川と、川をつないで上流へ",
      "原爆ドーム、平和記念公園、広島城の近くを通ります",
      "後半の牛田の川沿いは、広い川と山が見える",
    ],
    cautions: [
      SUMMER,
      NIGHT_RIVER,
      "片道です。帰りはアストラムラインの「不動院前」駅などが近くにあります。",
      "川と川をつなぐ区間は一般の道路です。信号と車に注意してください。",
    ],
    shoes: [{ purpose: "easy", text: "7km前後のゆっくりした走りに。毎日のジョグ用のシューズで十分です。" }],
    nearby: ["原爆ドーム", "平和記念公園", "広島城", "大芝水門"],
    facts: {
      start: fromOsm("御幸橋（西のたもと）"),
      distanceKm: traced(7.4),
      elevationGainM: traced(6),
      hills: traced("ほぼ平ら"),
      surface: onSite(),
      signals: { value: "ふつう", verified: false, note: "川と川をつなぐ区間で信号を渡ります（現地確認が必要です）" },
      toilets: onSite(),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("出発：広島電鉄「御幸橋」電停／帰り：アストラムライン「不動院前」駅"),
      nightSafety: onSite(),
      bestTime: { value: "朝・夕方", verified: false, note: "一般的な目安です。夏は日中を避けてください" },
    },
    difficulty: editorial(2),
    beginnerScore: editorial(4),
    mapQuery: "大芝水門 広島",
    runReport: {
      mode: "run",
      text: "記録アプリの画面から。1時間1分43秒、平均ペース 1km 9分01秒（距離にすると約6.8km）、上りの高低差 45m。",
      distanceKm: 6.8,
    },
    tags: ["川沿い", "平坦", "片道"],
    relatedArticles: [],
    sources: ROUTE_SOURCES,
    updatedAt: OPERATOR_CHECKED,
  },
  /* ------------------------------------------------------------ 運営者が通った道 3. 川をめぐる */
  {
    slug: "kawa-meguri",
    name: "川をめぐる、14km",
    kana: "かわをめぐる",
    area: "中区・南区",
    catch: "デルタの街を、川でひとまわり",
    description:
      "中央公園から北へ。本川に沿って三篠橋へ、白島の川沿いを抜けて京橋川の分かれ目まで。そこから京橋川に沿って南へくだり、縮景園の横、鶴見橋、比治山橋を過ぎて御幸橋まで。千田町を抜けて元安川に出たら、今度は川に沿って北へ、原爆ドームを通って戻ってきます。運営者は、朝から3時間ほどかけて歩きました。走っても、歩いても。",
    status: "surveyed",
    route: {
      gpx: "kawa-meguri.gpx",
      map: map("kawa-meguri"),
      kind: "loop",
      summary: "中央公園 → 本川 → 三篠橋 → 白島 → 京橋川（西岸）→ 御幸橋 → 元安川（東岸）→ 原爆ドーム → 中央公園",
      note: TRACED_NOTE,
      privacyChecked: "2026-12-20",
    },
    features: [
      "本川・京橋川・元安川。三つの川をつないで、街をひとまわり",
      "広島城、縮景園、原爆ドームの近くを通ります",
      "ほぼ平らで、長い距離を歩く・走る練習に",
      "途中の橋で曲がれば、短くすることもできます",
    ],
    cautions: [
      SUMMER,
      NIGHT_RIVER,
      "14kmあります。水分を持つか、途中で買える場所を確かめておきましょう。",
      "川と川をつなぐ区間は一般の道路です。信号と車に注意してください。",
    ],
    shoes: [
      { purpose: "long", text: "走るなら、後半も脚を守ってくれるクッションのあるシューズを。" },
      { purpose: "easy", text: "歩くなら、履き慣れたジョグ用のシューズがいちばん楽です。" },
    ],
    nearby: ["広島城", "縮景園", "原爆ドーム", "平和記念公園"],
    facts: {
      start: fromOsm("中央公園"),
      distanceKm: traced(13.2),
      elevationGainM: traced(6),
      hills: traced("ほぼ平ら"),
      surface: onSite(),
      signals: { value: "ふつう", verified: false, note: "川と川をつなぐ区間で信号を渡ります（現地確認が必要です）" },
      toilets: onSite(),
      water: onSite(),
      shade: onSite(),
      access: fromOsm("アストラムライン「県庁前」駅、広島電鉄「原爆ドーム前」電停など"),
      nightSafety: onSite(),
      bestTime: { value: "朝", verified: false, note: "運営者は冬の朝8時すぎに出発しました" },
    },
    difficulty: editorial(3),
    beginnerScore: editorial(2),
    mapQuery: "中央公園 広島市中区",
    runReport: {
      date: "2026-11-23",
      mode: "walk",
      text: "朝8時12分に出発して、11時25分に戻りました。記録は 14.16km、歩いていた時間は 2時間54分48秒（Apple Watch）。記録に残った天気は、晴れ・気温2℃。",
      distanceKm: 14.16,
    },
    tags: ["川沿い", "平坦", "周回", "ロング", "ウォーキング"],
    relatedArticles: [],
    sources: ROUTE_SOURCES,
    updatedAt: OPERATOR_CHECKED,
  },
];

export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);
export const publicCourses = () => courses.filter((c) => c.status !== "draft");
/** 検索エンジンに登録するコース（想定ルートあり・走って確認済み） */
export const indexableCourse = (c: Course) => c.status === "routed" || c.status === "surveyed" || c.status === "guide";
