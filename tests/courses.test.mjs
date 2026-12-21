import { test } from "node:test";
import assert from "node:assert/strict";
import { minutesFor, parsePace, formatMinutes, suggest, alternatives } from "../lib/course-plan.ts";
import { moodsOf, MOOD_RULES, pickTodayCourse } from "../lib/course-moods.ts";
import { shoeTypeFor } from "../lib/course-shoes.ts";
import { normalize } from "../lib/my-courses.ts";
import { seasonOf } from "../content/seasons.ts";

const c = (o = {}) => ({ slug: "a", name: "A", catch: "", area: "中区", wards: ["中区"], status: "routed", kind: "loop", km: 2, gainM: 0, tags: ["平坦"], ...o });

test("所要時間：距離 × ペース ＋ 上り10mごとに1分", () => {
  assert.equal(minutesFor(10, 6), 60);
  assert.equal(minutesFor(2.2, 7, 66), 2.2 * 7 + 6.6);
  assert.equal(formatMinutes(59.6), "1時間");
  assert.equal(formatMinutes(95), "1時間35分");
  assert.equal(formatMinutes(14.4), "14分");
});

test("ペースの入力：6:30・6分30秒・6.5・全角を読み、変な値は読まない", () => {
  assert.equal(parsePace("6:30"), 6.5);
  assert.equal(parsePace("6分30秒"), 6.5);
  assert.equal(parsePace("６：３０"), 6.5);
  assert.equal(parsePace("7"), 7);
  assert.equal(parsePace("6:75"), null);
  assert.equal(parsePace("0.5"), null);
  assert.equal(parsePace("abc"), null);
});

test("提案：周回は何周か、往復は途中で折り返し、片道は時間内だけ", () => {
  const loop = c({ slug: "loop", kind: "loop", km: 2 }); // 7分/km で14分
  const oab = c({ slug: "oab", kind: "out-and-back", km: 8 }); // 56分
  const one = c({ slug: "one", kind: "one-way", km: 8, tags: ["平坦"] });
  const r30 = suggest([loop, oab, one], { minutes: 30, mood: "relax", minPerKm: 7 });
  const by = Object.fromEntries(r30.map((x) => [x.course.slug, x]));
  assert.match(by.loop.how, /2周/);
  assert.match(by.oab.how, /途中で折り返して/);
  assert.equal(by.one, undefined, "片道は30分に収まらないので出さない");
  assert.ok(r30.length <= 3);
});

test("提案：時間の半分にも満たないものは出さない／合うものがなければ条件の変え方を出す", () => {
  const short = c({ slug: "s", km: 1.2, kind: "one-way", tags: ["坂道"], gainM: 56 });
  assert.equal(suggest([short], { minutes: 90, mood: "push", minPerKm: 7 }).length, 0);
  const tips = alternatives([short], { minutes: 90, mood: "push", minPerKm: 7 });
  assert.ok(tips.some((t) => t.includes("15分")));
});

test("提案：同じくらい合うなら、実走済みを先に", () => {
  const a = c({ slug: "routed", km: 4, kind: "loop" });
  const b = c({ slug: "surveyed", km: 4, kind: "loop", status: "surveyed" });
  assert.equal(suggest([a, b], { minutes: 30, mood: "relax", minPerKm: 7 })[0].course.slug, "surveyed");
});

test("気分：データから判断できることだけ。根拠の文が出る", () => {
  assert.deepEqual(moodsOf(c({ tags: ["川沿い", "平坦"], kind: "out-and-back", km: 4 })).sort(), ["mind", "short", "water"].sort());
  assert.equal(MOOD_RULES.water(c({ tags: ["川沿い", "海"] })), "川沿いから、海辺へ");
  assert.equal(MOOD_RULES.adventure(c({ kind: "one-way", km: 1.2, tags: [] })), null, "短い片道は冒険にしない");
  assert.match(MOOD_RULES.hill(c({ tags: ["坂道"], gainM: 66, km: 2.2 })), /66m/);
});

test("今日のコース：実走済みを日替わりで。なければルートのあるコースから", () => {
  const list = [{ status: "routed", route: {} }, { status: "surveyed", route: {}, n: 1 }, { status: "surveyed", route: {}, n: 2 }];
  const d1 = pickTodayCourse(list, new Date("2026-12-21T00:00:00Z"));
  const d2 = pickTodayCourse(list, new Date("2026-12-22T00:00:00Z"));
  assert.equal(d1.status, "surveyed");
  assert.notEqual(d1, d2);
  assert.equal(pickTodayCourse([{ status: "routed", route: {} }], new Date()).status, "routed");
});

test("シューズのタイプ：山道はトレイル（リンクなし）、長いロードはクッション、平らな道はデイリー", () => {
  assert.equal(shoeTypeFor(c({ tags: ["山", "縦走"] })).purpose, undefined);
  assert.equal(shoeTypeFor(c({ km: 13.2, tags: ["川沿い"] })).purpose, "cushion");
  assert.equal(shoeTypeFor(c({ km: 3.9, tags: ["川沿い", "平坦"] })).purpose, "easy");
});

test("自分の図鑑：読み込むデータを確かめ、知らないコースや重複を落とす", () => {
  const d = normalize({ want: ["a", "a", "zzz", 3], done: "x", fav: ["b"] }, new Set(["a", "b"]));
  assert.deepEqual(d.want, ["a"]);
  assert.deepEqual(d.done, []);
  assert.deepEqual(d.fav, ["b"]);
  assert.equal(normalize("壊れたデータ"), null);
});

test("季節：日本時間の月で決める", () => {
  assert.equal(seasonOf(new Date("2026-02-28T16:00:00Z")), "spring"); // 日本時間 3/1
  assert.equal(seasonOf(new Date("2026-12-21T00:00:00Z")), "winter");
  assert.equal(seasonOf(new Date("2026-07-01T00:00:00Z")), "summer");
});
