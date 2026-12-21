# 更新のしかた（運営者向け・最小の作業）

運営者がすることは、走る・写真を撮る・気づいたことを書きとめる、の三つだけ。あとは AI（Claude）に渡せば、サイトに反映されます。自分で直すときの場所も、下に書いておきます。

## 1. 走った記録を、コースに足す

渡すもの：Apple Watch などの記録の画面（スクリーンショット）か GPX、写真（あれば）、ひとことの感想。

- 登録する場所：`content/courses.ts` の、そのコースの `runReport`
- 書ける項目（空欄の項目は、ページに出ません）

| 項目 | 意味 |
| --- | --- |
| `date` | 走った日（記録に日付が写っていなければ書かない） |
| `mode` | `run`（走った）／`walk`（歩いた）／`went`（どちらか分からない） |
| `text` | 感想（運営者の言葉だけ。AI が作文しない） |
| `distanceKm`・`duration`・`device` | 記録の距離・時間・機器 |
| `shoes` | 履いたシューズ（`content/shoes.ts` の slug） |
| `season` | おすすめの季節・時間帯（感想として） |
| `shortcuts`・`after` | 短くできる地点・走ったあとに寄りたい場所 |
| `photos` | 写真の ID（`content/photos.ts`） |
| `essay` | 短いエッセイ（段落は空行で区切る） |

- 新しいコースは `content/courses.ts` に1件足すだけで、一覧・地図・詳細・今日の一本・関連記事・季節・サイトマップに反映されます（テンプレート：`docs/templates/course.md`）
- 新しいコースのルート線は、記録の画面から起こせます（手順：`scripts/README-routes.md`）
- 公開前に、自宅や生活圏が分からないことを確かめる（`docs/ops/course-privacy.md`。確認日を `route.privacyChecked` に。ないと `npm run check` で止まる）
- 実走したコースは `status: "surveyed"` に。トップの「今日、どこを走ろう。」に、日替わりで出るようになります

## 2. 写真を足す

1. 写真を `public/photos/` に置く（`python3 scripts/photos/grade.py` で色をととのえられる）
2. `content/photos.ts` に1件足す（撮影地・説明・`isHiroshima`）
3. コースの `photo`、記事の `hero`、記録の `photos` に ID を書く

## 3. 記事を足す

`content/articles/` に Markdown を1つ。書き方は `content/articles/README.md`。

- `category` を書けば、カテゴリーのページ・LIFE の「新しい読みもの」・サイトマップに自動で並ぶ
- 研究連載「美しく走る。」の記事は `series: { id: run-beautifully, order: 2 }` を足す。連載のページに自動で並ぶ
- 健康・医療に関わる記事は `medical: true`

## 4. 自動で動いているもの（触らなくてよい）

- シューズの仕様・価格の収集、点検、アメブロ記事の結びつけ：毎週（GitHub Actions）
- アメブロの新着：トップとシューズ研究所に、1時間ごとに反映
- セール：`content/sales.ts` の終了日を過ぎたら、自動で表示されなくなる。有効なセールがなければ、トップのセール枠ごと出ない
- 週1回の改善：Claude の定期実行（`docs/autonomy/loop.md`）
