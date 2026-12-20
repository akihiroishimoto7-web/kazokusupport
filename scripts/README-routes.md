# コースのルートと写真を作り直す手順

## 想定ルート（距離・累積標高・地図）

```bash
pip install pillow
python3 scripts/routes/routes.py scripts/routes/spec.json            # すべて
python3 scripts/routes/routes.py scripts/routes/spec.json hijiyama   # 1コースだけ
```

- `spec.json` に、コースの slug・名前・経由地点（緯度, 経度）を書きます
- 出力：`public/gpx/<slug>.gpx`、`public/maps/<slug>.webp`
- ルート：OpenStreetMap の徒歩ルート検索（routing.openstreetmap.de）
- 標高：国土地理院 標高API（約25mごと）
- 地図：地理院タイル（淡色地図）を加工
- 作ったら、地図画像を目で見て、ルートが意図した道（川沿い・お堀沿いなど）をたどっているか必ず確認してください
- サイト上の距離・累積標高は GPX から自動計算されます

## 運営者が通った道（記録の画面から起こす）

運営者から記録アプリの画面（スクリーンショット）が届いたときは、画面の線と距離表示（1kmごと）を、橋や公園などの目印と照らし合わせて経由地点を決め、`spec.json` に書いて `routes.py` で線を起こします。地理院地図に重ねて、画面の線と同じ岸・同じ橋を通っているかを目で確かめてください。

- 地図は簡潔な描き方（水面とルートと目印だけ）：`python3 scripts/routes/render_modern.py <slug>`（`SIMPLE` に目印を書く）。出力の zoom・bbox・width・height を `content/courses.ts` の `MAPS` に写す
- 橋や川底で標高が跳ねるため、標高は中央値で9点ずつならす（川沿いの平らな道で、記録の高低差とほぼ一致することを確認済み：元安川〜宇品灯台 62m／記録 61m）
- `status: "surveyed"`、`route.note` に「記録の画面から起こした目安」と書く。記録の値（距離・時間）は `runReport` に。日付が写っていなければ `date` は書かない

実際に走ったときは、腕時計やアプリの GPX を `public/gpx/<slug>.gpx` に置き換え、
`content/courses.ts` の `status` を `"surveyed"`、`runReport` に感想を書きます。

## 写真の色調補正

```bash
pip install pillow numpy
python3 scripts/photos/grade.py 元の写真.jpg public/photos/出力.jpg
```

早朝のやわらかな光を意識した、控えめなシネマティック補正（ハイライトの圧縮、ゆるやかなSカーブ、彩度を少し下げる、スプリットトーン、細かな粒子）をかけます。
