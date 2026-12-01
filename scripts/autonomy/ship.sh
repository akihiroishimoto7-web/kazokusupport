#!/usr/bin/env bash
# 確認済みの変更を、PR を通して main に反映する（GitHub Actions から使う）
#   ship.sh "<タイトル>" "<ブランチ名>" <git add するパス...>
# - AUTOSHIP=false のときは PR を作るだけでマージしない（緊急停止）
# - PR を作れない設定（Actions に PR 作成の許可がない）の場合は、Issue で知らせて止まる
set -euo pipefail
TITLE="$1"; BRANCH="$2"; shift 2
if git diff --quiet && [ -z "$(git ls-files --others --exclude-standard -- "$@")" ]; then
  echo "変更なし"; exit 0
fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git checkout -b "$BRANCH"
git add -- "$@"
git commit -m "$TITLE" -m "自動反映（レベル0：データ・点検レポート）。確認：npm run check / next build / リンク / 表示（スマホ・デスクトップ）"
git push -u origin "$BRANCH"
BODY="自動生成（docs/autonomy/policy.md のレベル0）。関門（check・build・リンク・表示）は通過済み。戻すとき：docs/autonomy/rollback.md"
if ! URL=$(gh pr create --title "$TITLE" --body "$BODY" --base main --head "$BRANCH" 2>&1); then
  echo "PR を作れませんでした: $URL"
  gh issue create --title "自動反映が止まっています：$TITLE" --body "GitHub Actions に PR 作成の許可がありません。Settings → Actions → General → Workflow permissions →「Allow GitHub Actions to create and approve pull requests」を有効にしてください。ブランチ $BRANCH に変更があります。" || true
  exit 1
fi
echo "$URL"
if [ "${AUTOSHIP:-true}" = "false" ]; then
  echo "AUTOSHIP=false のためマージしません"; exit 0
fi
gh pr merge "$URL" --squash --delete-branch
