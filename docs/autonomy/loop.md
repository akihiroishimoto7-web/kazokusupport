# AI の改善ループ（週1回）

スケジュール実行される AI（Claude）は、毎回この手順で動く。人の指示がなくても、ここから始められる。

## 1. 読む（10分）

1. `CLAUDE.md` → `docs/autonomy/policy.md`（何を自動でしてよいか）
2. `docs/status.md`、`docs/backlog.md`
3. 最新の点検：`docs/reports/`（週次）、`docs/agent/QUEUE.md`（データ）、`docs/seo/report.md`（SEO）
4. GitHub の Issue（monitor が作ったもの）と、開いている PR

## 2. 点検する

```bash
npm ci && npm run check && npx next build
npx next start -p 3100 &
npm run qa:crawl -- --base=http://localhost:3100
npm run qa:smoke -- --base=http://localhost:3100 --shots=<scratchpad>/shots   # 画面を自分の目で見る
npm run seo:audit -- --write
```

本番も同じように見る（`--base=https://kazokusupport-u8zk.vercel.app`）。スマートフォンの画面を必ず見る。

## 3. 選ぶ（優先順位）

1. 本番の不具合（monitor の Issue、リンク切れ、表示崩れ）
2. 情報の正しさ（古い価格、未確認の値の確認、新しい世代のモデル）
3. 読者の価値（ランナーの悩みに答える記事・機能、内部リンク、診断の精度）
4. 表示速度・アクセシビリティ
5. 検索需要（Search Console の数字があれば、表示が多くクリックが少ないページから）
6. 収益（読者の価値を損なわないもの。`docs/strategy.md`）

1回のループで、レベル0・1の改善を **1〜3件**。大きいものは分けて、次の回へ。レベル2は実装せず、提案を `docs/backlog.md` と運営者への報告に書く。

## 4. つくる・確かめる

- 調べものはサブエージェントで並列に。値は自分で原文と照合
- デザインは `docs/design/system.md` に従う。変えること自体を目的にしない
- 関門：`npm run check`・`next build`・`qa:crawl`・`qa:smoke`。画面を撮って、自分で厳しく見る

## 5. 出す・測る

1. 作業ブランチ → PR（何を・なぜ・どう測るか）→ マージ → 本番で表示を確認
2. `docs/status.md` に1行（日付・内容・状態・測り方）
3. 前回のループで入れた改善の効果を、測れる範囲で確かめて書く（GA4・Search Console の数字を運営者が共有している場合）

## 6. 報告する

最後に、運営者へ短く：やったこと、本番の URL、承認が必要な提案（あれば）。
