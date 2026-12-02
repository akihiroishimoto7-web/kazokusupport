import { site } from "@/content/site";
import { publicShoes } from "@/content/shoes";
import { getArticles } from "@/lib/articles";
import { courses } from "@/content/courses";

export const dynamic = "force-static";

/** AI 検索・LLM 向けの案内（https://llmstxt.org/ の書式） */
export function GET() {
  const u = site.url;
  const lines = [
    `# ${site.name}`,
    "",
    `> 広島在住の市民ランナーが運営する、個人のランニングメディア。「ただ、走る。」速さや記録より、走ることを暮らしの一部にすることを大切にしています。シューズの数値はメーカー公式と承認済みの情報源だけで確認し、未確認の値は未確認と書きます。紹介料でおすすめの順位を変えません。`,
    "",
    "## 編集方針",
    `- [編集方針・広告について](${u}/policy): 体験と調査の区別、広告表記、確認できない情報の扱い`,
    `- [運営者について](${u}/about)`,
    "",
    "## データ",
    `- [ランニングシューズの数値（JSON・出典つき）](${u}/data/shoes.json): 価格・重量・ドロップ・厚さ・発売日・前作からの変更。各値に出典URL・原文・確認日`,
    "",
    "## ランニングシューズ",
    `- [ランニングシューズ研究所](${u}/shoes)`,
    `- [シューズ診断](${u}/tools/shoe-finder): 走力・用途・予算から`,
    `- [シューズ比較](${u}/shoes/compare)`,
    ...publicShoes()
      .slice(0, 40)
      .map((s) => `- [${s.model ?? s.series}](${u}/shoes/${s.slug}): ${s.catch}`),
    "",
    "## 広島のランニングコース",
    ...courses.map((c) => `- [${c.name}](${u}/courses/${c.slug})`),
    "",
    "## 記事",
    ...getArticles().map((a) => `- [${a.title}](${u}/articles/${a.slug}): ${a.description}`),
    "",
    "## ツール",
    `- [マイシューズ](${u}/tools/my-shoes): 履いている靴の距離と見直しの目安（端末にだけ保存）`,
    `- [ランニング記録ノート](${u}/tools/log)`,
    `- [マラソンペース計算機](${u}/tools/pace)`,
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
