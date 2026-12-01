# 元に戻す

## 1. いちばん速い：Vercel の Instant Rollback（数秒）

1. https://vercel.com にログイン → プロジェクト `kazokusupport-u8zk` → Deployments
2. 問題が起きる前の Production デプロイを選ぶ → 「…」→ **Instant Rollback**
3. 本番がその状態に戻る（コードの履歴は変わらない）。原因を直した変更が main に入ると、また最新が本番になる

## 2. コードの履歴ごと戻す：rollback ワークフロー（数分）

1. GitHub → Actions → **rollback** → Run workflow
2. 戻したいコミットの SHA（PR のマージコミット）を入れる
3. 打ち消しコミットが作られ、関門を通して本番へ反映される

## 3. エージェントが戻すとき

```bash
git fetch origin main && git checkout -B fix origin/main
git revert --no-edit <SHA>
npm run check && npx next build
# PR を作ってマージ → 本番で確認
```

どの変更も 1つの squash コミットで main に入っているので、1コミットを打ち消せば戻る。
