# 作業キュー（自動生成）

> `npm run shoes:audit -- --write` で作り直します。最終生成: 2026-12-22

- 現行モデルの公式仕様があるシリーズ: **24 / 26**
- 登録モデル数: 35（現行 24・前の世代 11）
- 価格の記録: 96 件

## 値下がり（前回の記録より安くなったもの）

- saucony-guide-19: 20,900円 → 14,630円（2026-12-15 → 2026-12-22）
- saucony-ride-19: 20,900円 → 14,630円（2026-12-15 → 2026-12-22）

## やること（優先度順。P1 が最優先）

- [ ] P1［価格］adidas-adizero-boston-13: 価格の確認から22日。npm run shoes:collect
- [ ] P1［価格］adidas-adizero-duramo-sl-2: 価格の確認から22日。npm run shoes:collect
- [ ] P1［価格］adidas-adizero-evo-sl: 価格の確認から24日。npm run shoes:collect
- [ ] P1［価格］asics-gel-kayano-33: 価格の確認から24日。npm run shoes:collect
- [ ] P1［価格］asics-gel-nimbus-28: 価格の確認から22日。npm run shoes:collect
- [ ] P1［価格］asics-gt-2000-15: 価格の確認から22日。npm run shoes:collect
- [ ] P1［価格］asics-novablast-6: 価格の確認から22日。npm run shoes:collect
- [ ] P1［価格］hoka-arahi-9: 価格の確認から24日。npm run shoes:collect
- [ ] P1［価格］hoka-bondi-9: 価格の確認から24日。npm run shoes:collect
- [ ] P1［価格］hoka-clifton-11: 価格の確認から24日。npm run shoes:collect
- [ ] P1［価格］nb-1080-v15: 価格の確認から24日。npm run shoes:collect
- [ ] P1［価格］nb-rebel-v5: 価格の確認から24日。npm run shoes:collect
- [ ] P1［収集］brooks-ghost-18: 前回の収集が失敗（shopify 401）。URLが変わっていないか確認
- [ ] P2［収集］asics-jolt: 現行モデル未登録（asics は自動取得が拒否される: www.asics.com が 403（ボット対策））。公式ページを手作業で確認して data/shoes/models に追加するか、取得方法を見直す
- [ ] P2［収集］brooks-adrenaline-gts-24: 公式ストアに商品ページがない（2026-12-05 から）。サイトでは「掲載なし」と表示中。公式に残っていなければ、targets.json から外すか検討
- [ ] P2［収集］brooks-adrenaline-gts-25: 公式ストアに商品ページがない（2026-12-05 から）。サイトでは「掲載なし」と表示中。後継モデルの発売を確認し、あれば targets.json に current で追加、これは previous に
- [ ] P2［収集］brooks-ghost-17: 公式ストアに商品ページがない（2026-12-05 から）。サイトでは「掲載なし」と表示中。公式に残っていなければ、targets.json から外すか検討
- [ ] P2［収集］brooks-glycerin-22: 公式ストアに商品ページがない（2026-12-05 から）。サイトでは「掲載なし」と表示中。公式に残っていなければ、targets.json から外すか検討
- [ ] P2［収集］brooks-glycerin-23: 公式ストアに商品ページがない（2026-12-05 から）。サイトでは「掲載なし」と表示中。後継モデルの発売を確認し、あれば targets.json に current で追加、これは previous に
- [ ] P2［収集］nb-880: 現行モデル未登録（newbalance は自動取得が拒否される: www.newbalance.jp が 502（上流エラー））。公式ページを手作業で確認して data/shoes/models に追加するか、取得方法を見直す
- [ ] P2［収集］nike-pegasus-41: 公式ストアに商品ページがない（2026-12-08 から）。サイトでは「掲載なし」と表示中。公式に残っていなければ、targets.json から外すか検討
- [ ] P3［仕様］adidas-adizero-duramo-sl-2: dropMm が公式ページに見つからない（記載がないなら対応不要。別ページ・カタログに記載がないか確認）
- [ ] P3［仕様］adidas-adizero-duramo-sl-2: weightG が公式ページに見つからない（記載がないなら対応不要。別ページ・カタログに記載がないか確認）
- [ ] P3［仕様］asics-gel-nimbus-28: dropMm が公式ページに見つからない（記載がないなら対応不要。別ページ・カタログに記載がないか確認）
- [ ] P3［仕様］asics-gt-2000-15: dropMm が公式ページに見つからない（記載がないなら対応不要。別ページ・カタログに記載がないか確認）
- [ ] P3［仕様］hoka-arahi-9: dropMm が公式ページに見つからない（記載がないなら対応不要。別ページ・カタログに記載がないか確認）
- [ ] P3［仕様］mizuno-wave-inspire-22: dropMm が公式ページに見つからない（記載がないなら対応不要。別ページ・カタログに記載がないか確認）
- [ ] P3［仕様］mizuno-wave-rider-30: dropMm が公式ページに見つからない（記載がないなら対応不要。別ページ・カタログに記載がないか確認）
- [ ] P3［収集］adidas-adizero-boston: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］adidas-adizero-evo-sl: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］adidas-duramo: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］asics-gel-nimbus: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］asics-gt-2000: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］asics-novablast: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］hoka-arahi: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］hoka-bondi: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］mizuno-wave-inspire: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］nb-rebel: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］nike-revolution: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］nike-vomero: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
- [ ] P3［収集］on-cloudmonster: 前の世代が未登録（公式ストアに残っていれば、値下がり比較に使える）
