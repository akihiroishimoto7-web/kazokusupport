# 自律的に育つサイトの仕組み

人が毎回指示しなくても、AI がサイトを点検し、改善し、確かめ、公開し、効果を測る。そのための仕組みの全体図です。

## 全体の流れ

```
          ┌──────────── 毎日 ────────────┐
          │ monitor：本番の見張り          │ → 問題があれば Issue
          └───────────────────────────────┘
          ┌──────────── 毎週 ────────────┐
          │ weekly-data：収集・点検・レポート │ → 関門 → 自動で本番へ（レベル0）
          │ Dependabot：依存の更新           │ → 関門 → 自動で本番へ（パッチ・マイナー）
          │ AI の改善ループ（loop.md）        │ → 発見 → 実装 → 関門 → 本番 → 効果測定
          └───────────────────────────────┘
          すべての PR と main：check（品質の関門）
          戻す：Vercel Instant Rollback ／ rollback ワークフロー（rollback.md）
```

## 部品

| 部品 | 場所 | 費用 |
| --- | --- | --- |
| 品質の関門（型・内容・テスト・ビルド・リンク・スマホとデスクトップの表示） | `.github/workflows/ci.yml`、`scripts/qa/` | 無料（公開リポジトリ） |
| 週次の収集と自動反映 | `.github/workflows/weekly-data.yml`、`scripts/autonomy/ship.sh` | 無料 |
| 本番の見張り | `.github/workflows/monitor.yml` | 無料 |
| 依存関係の更新と自動マージ | `.github/dependabot.yml`、`.github/workflows/deps-automerge.yml` | 無料 |
| 元に戻す | `.github/workflows/rollback.yml`、Vercel の Instant Rollback | 無料 |
| AI の改善ループ | Claude のスケジュール実行（週1）＋ `docs/autonomy/loop.md` | 運営者の Claude プランの利用量 |
| 何を自動でしてよいか | `docs/autonomy/policy.md` | — |

## 止める・戻す

- **自動反映を止める**：GitHub → Settings → Secrets and variables → Actions → Variables で `AUTOSHIP` を `false`。PR は作るが、マージしない
- **AI の週次ループを止める**：claude.ai のスケジュール済みタスク（「RUN LIFE HIROSHIMA 週次の自律改善」）を無効にする
- **元に戻す**：`docs/autonomy/rollback.md`

## AI の進化を取り込む設計

- 仕事のやり方は、すべてこのリポジトリの文書（`CLAUDE.md`、`docs/`）とスクリプトにある。新しい AI は、それを読めば同じ水準から始められる
- 品質の関門は機械的に判定する（テスト・ビルド・表示）。AI の能力が上がっても下がっても、壊れたものは本番に出ない
- 改善の候補は、点検（QUEUE・SEO レポート・週次レポート・見張りの Issue）から毎回つくり直す。能力の高い AI ほど、より多く、より深い改善を同じ枠の中で進められる
- 判断の記録は `docs/status.md` に残す。なぜそうしたかが、次の AI に引き継がれる
