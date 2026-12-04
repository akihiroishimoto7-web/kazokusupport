import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEntryList, mergeEntries } from "../scripts/ameblo/entrylist.mjs";
import { linkEntries, isStaleDeal, relatedFor, recentDeals, pickForResult } from "../lib/ameblo-match.ts";

test("記事一覧：公開中の記事だけ、URL・タイトル・日付・画像を読む", () => {
  const o = (id, title, flg = "open", img = "/user_images/a.jpg") =>
    JSON.stringify({ blog_id: 1, entry_created_datetime: "2026-11-29T14:17:40.000+09:00", entry_id: id, entry_title: title, image_url: img, publish_flg: flg, theme_name: "ランニングシューズ" });
  const html = `<script>window.INIT_DATA={"a":${o(11, "公開の記事")},"b":${o(12, "下書き", "draft")},"c":${o(11, "公開の記事")},"d":${o(13, "外部画像", "open", "https://evil.example/x.jpg")}}</script>`;
  const r = parseEntryList(html, "myid");
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { url: "https://ameblo.jp/myid/entry-11.html", title: "公開の記事", date: "2026-11-29", theme: "ランニングシューズ", image: "https://stat.ameba.jp/user_images/a.jpg" });
  assert.equal(r[1].image, undefined);
});

test("記事一覧：記録に足すと、同じURLは新しい値に、新しい順", () => {
  const prev = [{ url: "u1", title: "古い題", date: "2026-01-01" }];
  const r = mergeEntries(prev, [{ url: "u1", title: "新しい題", date: "2026-01-01" }, { url: "u2", title: "別", date: "2026-02-01" }]);
  assert.deepEqual(r.map((e) => e.title), ["別", "新しい題"]);
});

test("セール記事は45日を過ぎたら出さない。レビューは古くても出す", () => {
  assert.equal(isStaleDeal({ title: "【50%OFF】ペガサスが9,999円！", date: "2026-09-01" }, "2026-12-04"), true);
  assert.equal(isStaleDeal({ title: "【50%OFF】ペガサスが9,999円！", date: "2026-11-20" }, "2026-12-04"), false);
  assert.equal(isStaleDeal({ title: "ペガサス41レビュー", date: "2025-01-01" }, "2026-12-04"), false);
});

test("関連記事：2足の両方に触れる記事を先に。名前の似た別モデルは結びつけない", () => {
  const linked = linkEntries([
    { title: "ペガサス41レビュー", url: "a", date: "2026-11-01" },
    { title: "ペガサス41 vs ゴースト17", url: "b", date: "2026-10-01" },
    { title: "ペガサス プラス 2は何が変わった？", url: "c", date: "2026-11-02" },
    { title: "走りをレベルアップする方法", url: "d", date: "2026-11-03" },
    { title: "おすすめ完全ガイド", url: "e", date: "2026-11-03" },
  ]);
  const r = relatedFor(linked, ["nike-pegasus", "brooks-ghost"], "2026-12-04");
  assert.deepEqual(r.map((e) => e.url), ["b", "a"]);
  assert.deepEqual(linked.find((e) => e.url === "d").shoes, []);
  assert.deepEqual(linked.find((e) => e.url === "e").shoes, []);
});

test("値下がりの記録：30日以内のセール記事だけ", () => {
  const linked = linkEntries([
    { title: "【40%OFF】クリフトン10が11,000円！", url: "new", date: "2026-11-20" },
    { title: "【40%OFF】クリフトン10が11,000円！", url: "old", date: "2026-10-01" },
    { title: "クリフトン10レビュー", url: "rev", date: "2026-11-25" },
  ]);
  assert.deepEqual(recentDeals(linked, "2026-12-04").map((e) => e.url), ["new"]);
});

test("診断の結果：順位が高い候補の記事を先に", () => {
  const linked = linkEntries([
    { title: "ゴースト17レビュー", url: "g", date: "2026-11-01" },
    { title: "ペガサス41レビュー", url: "p", date: "2026-10-01" },
  ]);
  assert.deepEqual(pickForResult(linked, ["nike-pegasus", "brooks-ghost"], "easy", 2).map((e) => e.url), ["p", "g"]);
});
