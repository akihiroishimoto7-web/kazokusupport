#!/usr/bin/env node
/**
 * アメブロの記事一覧を、data/ameblo/entries.json に蓄積します。
 * ------------------------------------------------------------------
 *   npm run ameblo:archive               … 一覧の1ページ目（新しい20件）だけ
 *   npm run ameblo:archive -- --all      … すべてのページ（はじめの1回・取りこぼしの確認用）
 *
 * RSS は最新10件しか出ないため、古い記事もシューズのページに結びつけられるように記録を残します。
 * 記録するのは URL・タイトル・公開日・テーマ・見出し画像の場所だけ（本文は保存しません）。
 * robots.txt で許可されている一覧ページ（/entrylist-*.html）を、間隔を空けて読みます。
 */
import fs from "node:fs";
import path from "node:path";
import { parseEntryList, mergeEntries } from "./entrylist.mjs";
import { linkEntries } from "../../lib/ameblo-match.ts";
import { shoeKeywords } from "../../content/ameblo-links.ts";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const all = process.argv.includes("--all");
const social = fs.readFileSync(path.join(ROOT, "content/social.ts"), "utf8");
const id = social.match(/amebaId:\s*"([a-zA-Z0-9_-]+)"/)?.[1];
if (!id) {
  console.log("アメブロのIDが content/social.ts にありません");
  process.exit(0);
}
const file = path.join(ROOT, "data/ameblo/entries.json");
const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).entries : [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let got = [];
for (let page = 1; page <= (all ? 200 : 1); page++) {
  const url = `https://ameblo.jp/${id}/entrylist${page === 1 ? "" : `-${page}`}.html`;
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; site-archive)" }, signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!res?.ok) {
    console.log(`${url}: 取得できず（${res?.status ?? "接続エラー"}）`);
    break;
  }
  const items = parseEntryList(await res.text(), id);
  const fresh = items.filter((e) => !got.some((g) => g.url === e.url));
  if (!fresh.length) break;
  got = got.concat(fresh);
  if (all) await sleep(1500);
}
const today = new Date().toISOString().slice(0, 10);
let entries = prev;
if (got.length) {
  entries = mergeEntries(prev, got);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ amebaId: id, updatedAt: today, entries }, null, 2) + "\n");
  console.log(`記録 ${entries.length} 件（今回読んだ ${got.length} 件、新規 ${entries.length - prev.length} 件）`);
} else {
  console.log("新しい記録はありません（取得できなかった可能性があります）");
}

// 点検：結びつけの結果を docs/agent/AMEBLO.md に（週次ループで見る）
const linked = linkEntries(entries);
const rows = Object.keys(shoeKeywords).map((slug) => {
  const hit = linked.filter((e) => e.shoes.includes(slug));
  return { slug, n: hit.length, last: hit[0]?.date ?? "—" };
});
const unmatched = linked.filter((e) => !e.shoes.length && /シューズ/.test(e.theme ?? "")).slice(0, 15);
const md = [
  "# アメブロ連携の点検（自動生成）",
  "",
  `生成：${today}／記録 ${entries.length} 件（${entries.at(-1)?.date ?? "—"} 〜 ${entries[0]?.date ?? "—"}）。手順は \`docs/ops/ameblo.md\`。`,
  "",
  "## シューズごとの関連記事",
  "",
  "0件のシューズは、HP のページに関連記事が出ない。アメブロで書く候補として運営者に伝える。",
  "",
  "| シューズ | 記事 | いちばん新しい記事 |",
  "| --- | --- | --- |",
  ...rows.sort((a, b) => a.n - b.n).map((r) => `| ${r.slug} | ${r.n} | ${r.last} |`),
  "",
  "## シューズのテーマなのに、どのシューズにも結びつかなかった新しい記事",
  "",
  "モデル名・愛称の取りこぼしなら `content/ameblo-links.ts` の `shoeKeywords` に足す（サイトにないモデルなら、そのままでよい）。",
  "",
  ...(unmatched.length ? unmatched.map((e) => `- ${e.date} ${e.title}`) : ["- なし"]),
  "",
];
fs.mkdirSync(path.join(ROOT, "docs/agent"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs/agent/AMEBLO.md"), md.join("\n"));
console.log("点検：docs/agent/AMEBLO.md");
