import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWeight, sameScale, weightDiff } from "../lib/shoe-profile.ts";
import { nextShoe } from "../lib/next-shoe.ts";
import { entryKind, generationIn, isRecommendableDeal } from "../lib/ameblo-match.ts";
import { diagnoseRotation, neededRoles } from "../lib/rotation.ts";
import { isShowableItem, saleDiscount, activeSales } from "../lib/sales.ts";

const P = (o = {}) => ({
  id: "a",
  series: "a",
  brand: "nike",
  name: "A",
  generation: null,
  lifecycle: "current",
  offStore: false,
  priceJpy: 15000,
  weight: parseWeight(280, "27cm"),
  dropMm: 10,
  stackHeelMm: 36,
  traits: ["neutral"],
  purposes: ["easy"],
  catch: "",
  similar: [],
  ...o,
});

test("重量：計測サイズ・幅・性別を読み取り、記載がなければそう書く", () => {
  const w = parseWeight(255, "メンズ 27.5cm・2E");
  assert.equal(w.sizeCm, 27.5);
  assert.equal(w.width, "2E");
  assert.equal(w.gender, "メンズ");
  assert.match(parseWeight(250).label, /計測サイズの記載なし/);
});

test("重量の差は、同じ計測サイズのときだけ出す", () => {
  assert.equal(weightDiff(parseWeight(280, "27cm"), parseWeight(260, "27.0cm")), -20);
  assert.equal(sameScale(parseWeight(280, "27cm"), parseWeight(260, "28cm")), false);
  assert.equal(weightDiff(parseWeight(280, "27cm"), parseWeight(260, "28cm")), null);
});

test("次の一足：軽くしたいとき、計測サイズが違う靴は候補にしない", () => {
  const cur = P();
  const light = P({ id: "b", series: "b", name: "B", weight: parseWeight(240, "27cm") });
  const other = P({ id: "c", series: "c", name: "C", weight: parseWeight(200, "28cm") });
  const r = nextShoe(cur, "lighter", [cur, light, other]);
  const ids = r.results.map((x) => x.p.id);
  assert.ok(ids.includes("b"));
  assert.ok(!ids.includes("c"));
});

test("次の一足：安くしたいとき、価格が未確認の靴は候補にしない", () => {
  const cur = P();
  const cheap = P({ id: "b", series: "b", name: "B", priceJpy: 9900 });
  const unknown = P({ id: "c", series: "c", name: "C", priceJpy: null });
  const ids = nextShoe(cur, "cheaper", [cur, cheap, unknown]).results.map((x) => x.p.id);
  assert.deepEqual(ids, ["b"]);
});

test("アメブロ：記事の種類と世代を見分ける", () => {
  assert.equal(entryKind("ペガサス41が40%OFF"), "sale");
  assert.equal(entryKind("ペガサス42とボメロ18を比較"), "compare");
  assert.equal(generationIn("ナイキ ペガサス 41 レビュー", "nike-pegasus"), 41);
});

test("アメブロ：New Balance メンズのセール記事は、標準幅（D）と書かれたものだけ", () => {
  const e = (title) => ({ title, shoes: ["nb-880"] });
  assert.equal(isRecommendableDeal(e("880v14 メンズD幅が30%OFF")), true);
  assert.equal(isRecommendableDeal(e("880v14 メンズ2Eが30%OFF")), false);
  assert.equal(isRecommendableDeal(e("880v14が30%OFF")), false);
});

test("履き分け：足りていれば買い足し不要。足りない役割だけ候補を出す", () => {
  const profiles = [P({ series: "jog", purposes: ["easy"] }), P({ id: "s", series: "speedy", name: "S", purposes: ["speed"], priceJpy: 18000 })];
  const base = { runsPerWeek: 3, monthlyKm: 60, workouts: "none", goal: "health", budget: null };
  const ok = diagnoseRotation({ ...base, owned: [{ label: "Jog", series: "jog" }] }, profiles);
  assert.equal(ok.enough, true);
  assert.equal(ok.candidates.length, 0);
  const need = diagnoseRotation({ ...base, workouts: "weekly", owned: [{ label: "Jog", series: "jog" }] }, profiles);
  assert.equal(need.enough, false);
  assert.deepEqual(need.missing, ["speed"]);
  assert.equal(need.candidates[0].items[0].series, "speedy");
  const poor = diagnoseRotation({ ...base, workouts: "weekly", budget: 10000, owned: [{ label: "Jog", series: "jog" }] }, profiles);
  assert.equal(poor.candidates[0].items.length, 0);
});

test("履き分け：月100km以上なら、長い距離向きの靴も必要", () => {
  assert.deepEqual(neededRoles({ monthlyKm: 150, workouts: "none", goal: "health" }), ["daily", "long"]);
});

const item = (o = {}) => ({
  shoe: "x",
  model: "M",
  msrpJpy: 16500,
  priceJpy: 11550,
  color: "黒",
  sizes: "26〜28cm",
  width: "D",
  gender: "メンズ",
  shippingJpy: 0,
  shop: "S",
  url: "https://example.com",
  checkedAt: "2026-12-20T21:00+09:00",
  verifyBy: "2026-12-27",
  inStock: true,
  source: "https://example.com",
  ...o,
});

test("セール：在庫切れ・確認期限切れ・終了は出さない。NB メンズは D だけ", () => {
  const today = "2026-12-21";
  assert.equal(isShowableItem(item(), "newbalance", today), true);
  assert.equal(isShowableItem(item({ width: "2E" }), "newbalance", today), false);
  assert.equal(isShowableItem(item({ width: "" }), "newbalance", today), false);
  assert.equal(isShowableItem(item({ width: "2E" }), "asics", today), true);
  assert.equal(isShowableItem(item({ inStock: false }), "asics", today), false);
  assert.equal(isShowableItem(item({ verifyBy: "2026-12-20" }), "asics", today), false);
  assert.equal(isShowableItem(item({ endsAt: "2026-12-20" }), "asics", today), false);
  assert.equal(saleDiscount(item()), 30);
  const s = activeSales([{ id: "s", title: "", shop: "", url: "", checkedAt: today, endsAt: "2026-12-31", items: [item(), item({ inStock: false })] }], () => "asics", today);
  assert.equal(s[0].items.length, 1);
});

test("アメブロ：金額だけを書いた題名も、価格を伝える記事として扱う（45日で出さない）", () => {
  assert.equal(entryKind("アシックス GT-2000 15が11,400円｜安定感のあるジョグ用を探している人へ"), "sale");
  assert.equal(entryKind("FuelCell Rebel v5が9,514円｜楽天スーパーSALE"), "sale");
  assert.equal(entryKind("ゲルニンバス28はどんな人に向く？ ペースを上げない日のジョグシューズ"), "other");
  assert.equal(entryKind("アディゼロ ボストン13はどんな練習に向く？"), "other");
});
