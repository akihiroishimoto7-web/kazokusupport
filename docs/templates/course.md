# コースを足すときのテンプレート

運営者が渡すもの（どれか一つでも可）：

- 記録：Apple Watch の画面のスクリーンショット、または GPX（ヘルスケアの書き出し → workout-routes）
- 写真：あれば。撮った場所がわかるように
- ひとこと：走ってみて感じたこと（なくてもよい。AI が感想を作ることはしない）
- 走った日・走ったか歩いたか

AI がすること：`content/courses.ts` に1件足すだけで、コース一覧・地図・詳細ページ・今日の一本・関連記事・季節・サイトマップに反映される。

```ts
{
  slug: "英数字とハイフン",            // URL になる。あとから変えない
  name: "コースの名前",
  area: "中区・南区",                  // 「・」区切り。エリアの絞り込みに使う
  catch: "ひとことで",
  story: { headline: "見出しのひとこと。", text: "その場所を走る魅力を短く。体験は書かない" },
  description: "どこからどこへ。事実だけ",
  status: "surveyed",                  // 実走済み。地図データだけなら "routed"
  photo: "写真ID（content/photos.ts）",
  route: {
    gpx: "slug.gpx", map: map("slug"), kind: "loop" | "out-and-back" | "one-way",
    summary: "出発 → 経由 → ゴール", note: TRACED_NOTE,
    goal: "片道のゴール", turn: "往復の折り返し",
    privacyChecked: "YYYY-MM-DD",      // docs/ops/course-privacy.md の確認日（実走ルートは必須）
  },
  features: ["よさ"], cautions: ["注意"], shoes: [],
  nearby: ["立ち寄り"],
  facts: { start, access, toilets, water, surface, signals, shade, nightSafety, bestTime, ... }, // 確かめられないものは onSite()
  seasonNotes: { spring: "確かめられる事実だけ" },  // 任意。開花や紅葉を断定しない
  tags: ["川沿い", "平坦", "周回"],    // 気分・提案・地図の判定に使う（川沿い・海・山・坂道・公園・お城・平坦）
  runReport: { date, mode, text, distanceKm, duration, device, shoes, photos, essay },
  ...
}
```

ルート線と地図：`scripts/README-routes.md`。公開前の確認：`docs/ops/course-privacy.md`。
