#!/usr/bin/env node
/**
 * 走る暦の点検（週1回）。content/events.ts の根拠の言葉が、公式ページにまだ書かれているかを確かめます。
 *   npm run events:check             … 画面に表示
 *   npm run events:check -- --write  … data/events/checks.json と docs/agent/CALENDAR.md に保存
 *
 * - 書かれていれば、確認日が新しくなる。消えていれば、画面に「要確認」と出る（日付を推測で書き換えることはしない）
 * - 「開催中止」「延期のお知らせ」などの言葉が新しく現れたときも「要確認」
 * - つながらないページは「変わった」とはみなさない。3回続けて確かめられなければ「要確認」になる
 * - 終わった大会は見に行かない
 * - 新しく現れた「中止」の言葉を読んで、この大会のことではないとわかったら --accept=<大会のid> を付けて実行（基準に入れる）
 */
import fs from "node:fs";
import path from "node:path";
import { events } from "../../content/events.ts";
import { cancelNotices, confirmedAt, daysBetween, isPast, missingEvidence, needsCheck, todayJst } from "../../lib/events.ts";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const FILE = path.join(ROOT, "data/events/checks.json");
const write = process.argv.includes("--write");
const accepted = new Set((process.argv.find((a) => a.startsWith("--accept=")) ?? "").slice(9).split(",").filter(Boolean));
const today = todayJst();
const prev = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { ranAt: null, events: {}, notices: {} };

const cache = new Map();
function get(url) {
  if (!cache.has(url)) {
    cache.set(
      url,
      (async () => {
        for (let i = 0; i < 2; i++) {
          try {
            const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (compatible; RUNLIFE-calendar-check/1.0)" }, signal: AbortSignal.timeout(20000) });
            if (r.ok) return { html: await r.text() };
            if (r.status === 404 || r.status === 410) return { gone: r.status };
            if (i) return { error: `HTTP ${r.status}` };
          } catch (e) {
            if (i) return { error: String(e.cause?.code ?? e.name ?? e) };
          }
        }
      })(),
    );
  }
  return cache.get(url);
}

const out = { ranAt: today, events: {}, notices: { ...prev.notices } };
const lines = [];
await Promise.all(
  events
    .filter((e) => !isPast(e, today))
    .map(async (e) => {
      const changed = [];
      const errors = [];
      for (const s of e.sources) {
        const r = await get(s.url);
        if (r.error) {
          errors.push(`${s.name}：${r.error}`);
          continue;
        }
        if (r.gone) {
          changed.push(`${s.name}：ページがない（${r.gone}）`);
          continue;
        }
        for (const m of missingEvidence(r.html, s.evidence)) changed.push(`${s.name}：「${m}」が見つからない`);
        const now = cancelNotices(r.html);
        const known = accepted.has(e.id) ? now : (prev.notices?.[s.url] ?? null);
        // 初めて見るページの言葉は、注意書きの可能性があるので、基準として記録し、原文を読むよう知らせる
        for (const n of now) if (!known) lines.push(`- [ ] ${e.name}：初回の点検で「${n}」がある。原文を確かめる（${s.url}）`);
        const added = known ? now.filter((n) => !known.includes(n)) : [];
        for (const n of added) changed.push(`${s.name}：「${n}」が新しく現れた`);
        // 新しく現れた言葉は、--accept するまで基準に入れない
        out.notices[s.url] = known ?? now;
      }
      const before = prev.events?.[e.id];
      out.events[e.id] = {
        okAt: !changed.length && !errors.length ? today : (before?.okAt ?? null),
        // つながらなかったときは、前回わかっていた変更を忘れない
        ...(changed.length ? { changed } : errors.length && before?.changed ? { changed: before.changed } : {}),
      };
      for (const c of changed) lines.push(`- [ ] ${e.name}（${e.start}）：${c}。原文を読み、content/events.ts を直して checkedAt を今日に`);
      for (const c of errors) lines.push(`- ${e.name}：今回は確かめられなかった（${c}）`);
    }),
);
const upcoming = events.filter((e) => !isPast(e, today));
const flagged = upcoming.filter((e) => needsCheck(e, out.events[e.id], out.ranAt, today));
out.events = Object.fromEntries(Object.entries(out.events).sort(([a], [b]) => a.localeCompare(b)));
out.notices = Object.fromEntries(Object.entries(out.notices).sort(([a], [b]) => a.localeCompare(b)));

const newest = events.map((e) => e.checkedAt).sort().at(-1);
const md = [
  "# 走る暦の点検（自動生成）",
  "",
  `> \`npm run events:check -- --write\` で作り直します。最終：${today}。手順は docs/ops/calendar.md`,
  "",
  `- これからの大会：${upcoming.length}件（今回、原文と照合できた：${upcoming.filter((e) => out.events[e.id]?.okAt === today).length}件）`,
  `- 画面で「要確認」になっている：${flagged.length}件`,
  `- 最後に原文を読んだ日：${newest}（${daysBetween(newest, today)}日前）。新しい大会を探すのは、週1回の AI の仕事（自動では増えない）`,
  "",
  "## 確かめること",
  "",
  ...(lines.length ? lines.sort() : ["- なし"]),
  "",
  "## 確認日",
  "",
  ...upcoming.map((e) => `- ${e.start} ${e.name}：${confirmedAt(e, out.events[e.id])}`),
  "",
].join("\n");
console.log(md);
if (write) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(out, null, 2) + "\n");
  fs.writeFileSync(path.join(ROOT, "docs/agent/CALENDAR.md"), md);
}
