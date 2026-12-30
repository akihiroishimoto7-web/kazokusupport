# シューズのデータの不足（2026-12-21 時点。12-30 に NOVABLAST 5 を追加）

研究所の機能（次の一足・ポジショニングマップ・新旧比較・履き分け診断）は、ここにある値がそろうほど精度が上がる。どれも「未確認」のまま推測で埋めない。調べたら `data/shoes/models/*.json`（出典つき）に足し、`npm run shoes:db`。

対象：公開中の現行モデル 26足（前の世代を除く）。

## 優先度 高（機能の答えが変わる）

- **前の世代が未登録**（新旧比較に出せない）：ADIZERO BOSTON 13、ADIZERO EVO SL、ADIZERO DURAMO SL 2、GEL-NIMBUS 28、GT-2000 15、ARAHI 9、BONDI 9、WAVE INSPIRE 22、FuelCell Rebel v5、Revolution 8、Vomero 18、Cloudmonster 3
- **重量が未確認**（マップ・「軽く」に出ない）：JOLT、Fresh Foam X 880、ADIZERO DURAMO SL 2
- **重量の計測サイズの記載なし**（ほかの靴と重さをくらべられない）：Cloudmonster 3、RIDE 19、GUIDE 19、ENDORPHIN SPEED 6
- **定価が未確認**（マップ・「安く」・履き分けの候補に出ない）：JOLT、Vomero 18、Fresh Foam X 880、ARAHI 9
- **モデル（世代）が未登録**：JOLT、Fresh Foam X 880

## 優先度 中（マップの「厚さ×ドロップ」）

- ドロップ未確認：GEL-NIMBUS 28、GT-2000 15、JOLT、Fresh Foam X 880、ARAHI 9、ADIZERO DURAMO SL 2、WAVE RIDER 30、WAVE INSPIRE 22
- かかとの厚さ未確認：GEL-NIMBUS 28、GEL-KAYANO 33、GT-2000 15、JOLT、Pegasus 42、Revolution 8、1080v15、Fresh Foam X 880、ARAHI 9、ADIZERO DURAMO SL 2、Cloudmonster 3、Ghost 18、Adrenaline GTS 25、Glycerin 23、WAVE RIDER 30、WAVE INSPIRE 22

## まだ構造がないもの

- ミッドソール・アウトソールの素材名（新旧比較では「未確認」と表示中）。仕様表に素材の項目があるメーカーから、出典つきで足す
- 運営者の実走レビュー：0件（`content/road-tests.ts`）。運営者が履いた靴だけ
- 履き心地の評価（クッション・反発・安定・フィット）：全シリーズ未評価。実走か十分な調査のあとに、根拠を書き添えてつける
- 個別のセール商品：0件（`content/sales.ts` の `items`）

## 確かめ方の約束

- 重量は、メーカーの計測サイズ（例：メンズ 27.0cm）と幅を必ず添える
- 販売店・メディアの値は、メーカー公式で見つからないときだけ。出典の種類が分かるように書く
- 型番（styleCode）があれば書く。アメブロ記事・セール商品との取り違えを防ぐ
