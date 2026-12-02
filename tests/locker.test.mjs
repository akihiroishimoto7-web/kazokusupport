import { test } from "node:test";
import assert from "node:assert/strict";
import { coverage, mileage, parseLocker, rotationNotes, wear } from "../lib/locker.ts";

const shoe = (o = {}) => ({ id: "a", label: "Brooks Ghost 18", series: "brooks-ghost", since: "2026-11-01", startKm: 100, targetKm: 500, ...o });

test("マイシューズ: 距離は登録時の距離＋記録ノートでその靴を選んだ距離", () => {
  const runs = [
    { id: "1", date: "2026-11-02", km: 10, sec: 3600, shoe: "a" },
    { id: "2", date: "2026-11-03", km: 5.5, sec: 2000, shoe: "b" },
    { id: "3", date: "2026-11-04", km: 8.2, sec: 2900, shoe: "a" },
  ];
  assert.equal(mileage(shoe(), runs), 118.2);
});

test("マイシューズ: 見直しの目安は利用者の値。未設定なら判定しない", () => {
  assert.equal(wear(shoe({ startKm: 460 }), []).state, "review");
  assert.equal(wear(shoe({ startKm: 300 }), []).state, "mid");
  assert.equal(wear(shoe({ startKm: 10 }), []).state, "fresh");
  assert.equal(wear(shoe({ targetKm: null }), []).state, "unset");
});

test("マイシューズ: 用途のかたよりと、押しつけない一言", () => {
  const purposes = { "brooks-ghost": ["easy", "first", "long"], "saucony-endorphin-speed": ["speed"] };
  const one = [shoe()];
  const cov = coverage(one, (s) => purposes[s] ?? []);
  assert.deepEqual(cov.daily, ["a"]);
  assert.deepEqual(cov.long, ["a"]);
  const notes = rotationNotes(one, cov);
  assert.ok(notes.some((n) => n.includes("一足でも")));
  const two = [shoe(), shoe({ id: "b", label: "Ghost 17", series: "brooks-ghost" })];
  const notes2 = rotationNotes(two, coverage(two, (s) => purposes[s] ?? []));
  assert.ok(notes2.some((n) => n.includes("必要ありません")), "速い練習の靴がなくても、必要だとは言わない");
});

test("マイシューズ: 壊れたデータでも落ちない", () => {
  assert.deepEqual(parseLocker("not json"), []);
  assert.deepEqual(parseLocker('{"x":1}'), []);
  const v = parseLocker('[{"id":"a","label":"x","startKm":-5,"targetKm":"abc"}]');
  assert.equal(v[0].startKm, 0);
  assert.equal(v[0].targetKm, null);
});
