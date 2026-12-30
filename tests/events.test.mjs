import { test } from "node:test";
import assert from "node:assert/strict";
import { cancelNotices, confirmedAt, entryState, missingEvidence, needsCheck, splitEvents, todayJst } from "../lib/events.ts";
import { parseAmebloRss } from "../lib/ameblo-parse.ts";

const ev = (o = {}) => ({ id: "a", name: "大会", start: "2027-01-17", city: "広島市", place: "会場", distances: ["10km"], url: "https://example.jp/", sources: [], checkedAt: "2026-12-22", ...o });

test("暦：今日は日本時間で決める", () => {
  assert.equal(todayJst(Date.parse("2026-12-31T15:00:00Z")), "2027-01-01");
  assert.equal(todayJst(Date.parse("2026-12-31T14:59:00Z")), "2026-12-31");
});

test("暦：申込の状態。締切の当日はまだ申し込める", () => {
  const e = ev({ entry: { closesOn: "2027-01-05" } });
  assert.equal(entryState(e, "2026-12-20").label, "申込は1月5日まで");
  assert.equal(entryState(e, "2026-12-22").label, "申込は1月5日まで（あと14日）");
  assert.equal(entryState(e, "2027-01-05").label, "申込は今日まで");
  assert.equal(entryState(e, "2027-01-06").tone, "closed");
  assert.equal(entryState(ev({ entry: { full: true, closesOn: "2027-01-05" } }), "2026-12-22").label, "定員に達しました");
  // 締切がわからないものを「受付中」と書かない
  assert.equal(entryState(ev(), "2026-12-22").label, "申込は公式サイトで確認");
  assert.equal(entryState(ev({ kind: "watch" }), "2026-12-22"), null);
});

test("暦：月ごとに分け、終わった大会は記録に残る。2日間の大会は最終日まで「これから」", () => {
  const list = [ev({ id: "b", start: "2027-02-21", end: "2027-02-22" }), ev()];
  assert.deepEqual(splitEvents(list, "2027-02-22").months.map((m) => m.key), ["2027-02"]);
  assert.deepEqual(splitEvents(list, "2027-02-23").past.map((e) => e.id), ["b", "a"]);
});

test("暦：公式の記載が変わったら要確認。原文を読み直せば消える", () => {
  const changed = { okAt: "2026-12-22", changed: ["日付が見つからない"] };
  assert.equal(needsCheck(ev(), changed, "2026-12-29", "2026-12-29"), true);
  assert.equal(needsCheck(ev({ checkedAt: "2026-12-30" }), changed, "2026-12-29", "2026-12-30"), false);
  assert.equal(needsCheck(ev(), { okAt: "2026-12-29" }, "2026-12-29", "2026-12-30"), false);
  assert.equal(confirmedAt(ev(), { okAt: "2026-12-29" }), "2026-12-29");
});

test("暦：つながらない日が続いたら要確認（1回では変えない）", () => {
  const e = ev({ start: "2027-05-30" });
  assert.equal(needsCheck(e, { okAt: "2026-12-22" }, "2026-12-29", "2027-01-05"), false);
  assert.equal(needsCheck(e, { okAt: "2026-12-22" }, "2027-01-12", "2027-01-14"), true);
});

test("暦：照合は、全角・半角、空白、波線、タグの違いを無視する", () => {
  const html = "<p>開催日：<b>２０２７年</b>3月21日 （日）</p><script>2027年9月9日</script>&nbsp;12時00分〜15時30分";
  assert.deepEqual(missingEvidence(html, ["開催日:2027年3月21日(日)", "12時00分～15時30分"]), []);
  assert.deepEqual(missingEvidence(html, ["2027年9月9日"]), ["2027年9月9日"]);
});

test("暦：中止の知らせを見つける。ほかの大会のレビューや一覧は数えない", () => {
  assert.deepEqual(cancelNotices("<h2>大会中止のお知らせ</h2>").length > 0, true);
  assert.deepEqual(cancelNotices("過去のレビュー 開催中止から練習会 レビューをもっと見る 本文 この主催者の他のイベント 悪天候の為、開催中止"), []);
  assert.deepEqual(cancelNotices("荒天の場合は中止することがあります"), []);
});

test("アメブロの要約に &nbsp; が残らない", () => {
  const xml = "<item><title>題</title><link>https://ameblo.jp/x/entry-1.html</link><pubDate>Mon, 21 Dec 2026 00:00:00 +0900</pubDate><description><![CDATA[<p>走る&nbsp;&nbsp;前に</p>&amp;nbsp;次]]></description></item>";
  assert.equal(parseAmebloRss(xml, "x")[0].summary, "走る 前に 次");
});

test("暦：「◯日 00:00」締切は、申し込める最後の日を前の日として示す", () => {
  const e = ev({ entry: { closesOn: "2027-01-18", atMidnight: true } });
  assert.equal(entryState(e, "2026-12-30").label, "申込は1月17日まで（18日0時締切）");
  assert.equal(entryState(e, "2027-01-10").label, "申込は1月17日まで（18日0時締切・あと7日）");
  assert.equal(entryState(e, "2027-01-17").label, "申込は今日まで（18日0時締切）");
  assert.equal(entryState(e, "2027-01-18").tone, "closed");
  // 月をまたぐ
  assert.equal(entryState(ev({ entry: { closesOn: "2027-02-01", atMidnight: true } }), "2027-01-01").label, "申込は1月31日まで（1日0時締切）");
});
