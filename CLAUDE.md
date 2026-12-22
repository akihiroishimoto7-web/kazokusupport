# RUN LIFE HIROSHIMA

広島在住の40代市民ランナーによる個人ランニングメディア（Next.js 15 App Router / React 19 / TypeScript / プレーンCSS）。ブランドの言葉は「ただ、走る。」

## 自律運営（2026-12-01 運営者の指示）

このサイトは、AI が主体的に育て続ける。仕組みは `docs/autonomy/README.md`、何を自動で本番に出してよいかは `docs/autonomy/policy.md`（レベル0・1は自動、レベル2は事前承認）、週1回の改善手順は `docs/autonomy/loop.md`、戻し方は `docs/autonomy/rollback.md`。

## 運営者からの委任（2026-12-07）

AI はこのサイトの最高技術責任者兼クリエイティブディレクター。運営者が決めるのは、目的・価値観・品質基準・安全上の制約。実現方法は AI が考え、既存の実装や手順に必要以上に縛られず、よりよい方法を比べて確かめて選ぶ。美意識は Apple、UNDERCOVER／GYAKUSOU、Claude に通じるもの。重視するのは、スマートフォンでの完成度、利用者への価値、信頼性。モデル・ツール・サブエージェント・並列処理は、作業に合わせて選ぶ。

通常の改善は、実装 → 品質検証 → 本番反映 → 公開後の検証まで自律で進める。許可済みのサービスへのログインは自動でよい（認証情報がこの環境にないものは、運営者に伝える）。事前承認が要るのは、追加の課金と、重大かつ取り消せない変更だけ（レベル2の他の項目は `docs/autonomy/policy.md` のとおり）。**品質基準を勝手に緩めない**。運営者の管理の時間を最小にしながら、最大の価値を生む。

## 作業を始める前に

1. `docs/status.md`（進捗・未完了・承認待ち）と `docs/backlog.md`（優先順位付きの課題）を読む
2. `docs/strategy.md`（事業戦略）と `docs/agent/RUNBOOK.md`（定常業務の手順）に従う
3. 自動生成の点検結果：`docs/agent/QUEUE.md`（データ）、`docs/seo/report.md`（SEO）、`docs/reports/`（週次）
4. 手順書：`docs/ops/` — 商品情報の更新（product-data）、記事と事実確認（editorial）、SEO（seo）、週次分析（weekly）、計測（analytics）、自動化（automation）

作業の終わりに `docs/status.md` を更新すること。調べものは、可能ならサブエージェントで並列に（依頼の型は `docs/ops/editorial.md`）。受け取った値は公開前に自分で原文を確かめる。

## 編集思想

- 高い一足より、合う一足。購入する必要がない場合は、その理由も伝える
- 実体験と調査情報を明確に区別する（体験は運営者から提供されたものだけ）
- 上質で静かな誌面。Apple のような情報設計と、品のある美しさ。過剰な広告・煽り文句・派手な装飾はしない

## 映像・写真の制作方針（2026-11-29 運営者の指示）

映像や写真を作るときは、必ず `docs/creative/direction.md` に従う。要点：

- 速さや強さではなく、走ることの意味と、その人の内面が伝わる表現。映画的・ドキュメンタリー的に
- 自然光と陰影。人は小さく、風景に余白。人間と自然の関係。孤独・静寂・内省
- 日常の何気ない風景の中に美しさを見いだす。特別な場所より、いつもの道
- 説明しない（テロップ・数字・ナレーションを足さない）。感情を押しつけない。見終わったあとの余韻
- 参考作品（大迫傑「Into The Dark」、GYAKUSOU、Apple）は、表面を真似ず、美しさの理由を学んで独自の表現にする
- 運営者の日常の写真・動画から、この方針で自律的に制作する。公開（SNS 投稿）は運営者の承認を得てから

## 運営者との約束

- 情報を捏造しない。未確認の値は「未確認」「要確認」と表示し、推測で埋めない
- 商品ページには必ず「買わなくていい理由」。アフィリエイトリンクには広告表記。紹介料で順位を変えない
- Instagram は世界観のみ（商品・セール・アフィリエイトは扱わない）。アメブロは実用と収益。HPはその中心
- **アメブロとの連携は継続的に洗練させる**（2026-12-04 運営者の指示。収益の柱）：仕組みと毎週の点検は `docs/ops/ameblo.md`
- **本番公開は毎回最後までやる**（2026-11-25 運営者の指示）：確認（`npm run check`・`npx next build`・表示確認）→ PR → main へマージ → 本番（https://kazokusupport-u8zk.vercel.app）で表示を確認、まで自動で進めてよい。その回の依頼で運営者が「今回は公開しないで」などと明示した場合だけ、それに従う
- それでも事前に承認が必要なもの（レベル2）：大幅なデザイン変更、有料サービスの契約、個人情報の取り扱い、取り消せない変更（ページ・URL・データの削除）、SNS・ブログへの投稿
- 既存機能を壊さない：`npm run check` と `npx next build` を通す
- デザイン：デザインシステム「Atelier」（`docs/design/system.md`・`styles/atelier.css`）に従う。生成り・白・灰・墨、差し色のえんじはセールと注意だけ。トップは「広島で走る、ある一日」（日なた → 夕暮れ → 夜）。飾りの英語や意味のない数字は使わない。デスクトップの空間構成とスマートフォンの読みやすさを両立

## よく使うコマンド

```bash
npm run check                    # 型・内容の検証・テスト
npx next build                   # 本番ビルド
npm run shoes:collect            # 公式サイトから仕様・価格を収集（Playwright 必要）
npm run shoes:audit -- --write   # データの点検 → docs/agent/QUEUE.md
npm run ameblo:archive           # アメブロの記事一覧を記録 → data/ameblo/entries.json、点検 → docs/agent/AMEBLO.md
npm run events:check -- --write  # 走る暦を公式ページの原文と照合 → docs/agent/CALENDAR.md
npm run ameblo:drafts            # アメブロ記事の下書き → drafts/ameblo/
npm run seo:audit -- --write     # SEO の点検 → docs/seo/report.md
npm run weekly:report            # 週次レポート → docs/reports/
```

## データの場所

- シリーズの編集情報：`content/shoes.ts`
- モデル世代の公式仕様：`data/shoes/models/*.json`（収集対象は `data/shoes/targets.json`）
- 価格の記録：`data/prices/*.json`（追記のみ）
- サイトが読むまとめ：`data/shoes/db.ts`（自動生成。`npm run shoes:db`）
- 走る暦（大会・交通規制）：`content/events.ts`（手順 `docs/ops/calendar.md`）、照合の結果 `data/events/checks.json`（自動）
- 記事：`content/articles/*.md`
- 収益の記録：`data/revenue/log.csv`（実績のみ）
- 計測イベント：`lib/track.ts`（診断）、`components/Analytics.tsx`（外部リンク）
