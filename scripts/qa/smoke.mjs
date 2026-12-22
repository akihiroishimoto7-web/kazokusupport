#!/usr/bin/env node
/**
 * 表示の点検（スマートフォンとデスクトップ）。本番の前に、実際のブラウザで主要ページを開いて確かめます。
 *   node scripts/qa/smoke.mjs --base=http://localhost:3100 [--shots=dir]
 * 確かめること：HTTP 200、title、h1 がちょうど1つ、横スクロールなし、alt のない画像なし、コンソールエラーなし、文字のコントラスト（スマートフォン）
 * Playwright が必要（CI では npm i --no-save playwright@1.56.1 で入れる）
 */
import { createRequire } from "node:module";
import fs from "node:fs";

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const base = String(args.base ?? "http://localhost:3100").replace(/\/$/, "");
const shots = typeof args.shots === "string" ? args.shots : null;
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// 文字の読みやすさ（WCAG AA のコントラスト）を axe-core で測る
const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

export const PAGES = [
  "/",
  "/start",
  "/shoes",
  "/shoes/brooks-ghost",
  "/shoes/compare",
  "/shoes/models/nike-pegasus-41-vs-nike-pegasus-42",
  "/tools/shoe-finder",
  "/tools/my-shoes",
  "/tools/log",
  "/tools/shoe-finder?experience=some&goal=health&concern=none&feel=unknown&width=unknown&budget=low",
  "/articles/column-osako-style",
  "/courses",
  "/courses/riverside-run",
  "/race",
  "/life",
  "/run-beautifully",
  "/essays",
  "/tools",
  "/features/gyakusou",
  "/gear",
  "/deals",
  "/policy",
];
const VIEWPORTS = [
  { name: "phone", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: "desktop", viewport: { width: 1440, height: 900 } },
];

const failures = [];
const warnings = [];
const browser = await chromium.launch();
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: 1 });
  // 計測（GA）には外へ出さない
  await ctx.route(/googletagmanager|google-analytics|analytics\.google/, (r) => r.fulfill({ status: 204, body: "" }));
  for (const path of PAGES) {
    // ページごとに新しいタブで開く（前のページの遅れて届くイベントを、次のページの問題として数えないため）
    const page = await ctx.newPage();
    const errors = [];
    const onConsole = (m) => m.type() === "error" && errors.push(m.text().slice(0, 160));
    const onPageError = (e) => errors.push(String(e).slice(0, 160));
    page.on("console", onConsole);
    page.on("pageerror", onPageError);
    const res = await page.goto(base + path, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelectorAll("h1").length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      noAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
    }));
    const problems = [];
    if (!res || res.status() !== 200) problems.push(`HTTP ${res?.status()}`);
    if (!r.title) problems.push("title がない");
    if (r.h1 !== 1) problems.push(`h1 が ${r.h1} 個`);
    if (r.overflow > 1) problems.push(`横にはみ出し ${r.overflow}px`);
    if (r.noAlt) problems.push(`alt のない画像 ${r.noAlt} 枚`);
    // React #418（ハイドレーションの不一致）は本番でまれに出る（React が自動で描き直すので表示は壊れない）。
    // 原因を調査中のため、警告として記録し、失敗にはしない（docs/backlog.md）
    const hydration = errors.filter((e) => e.includes("React error #418"));
    const realErrors = errors.filter((e) => !e.includes("React error #418"));
    if (hydration.length) warnings.push(`[${vp.name}] ${path}: React #418（ハイドレーションの不一致）`);
    if (realErrors.length) problems.push(`コンソールエラー: ${realErrors.join(" | ")}`);
    if (vp.isMobile) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.evaluate(axe);
      const low = await page.evaluate(async () => {
        const run = await window.axe.run({ exclude: [[".site-footer__giant"]] }, { runOnly: ["color-contrast"], resultTypes: ["violations"] });
        return run.violations.flatMap((v) => v.nodes.map((n) => `${n.target[0]}（${n.any[0]?.data?.contrastRatio ?? "?"}）`));
      });
      if (low.length) problems.push(`文字が読みにくい ${low.length}か所: ${low.slice(0, 4).join("、")}`);
    }
    if (problems.length) failures.push(`[${vp.name}] ${path}: ${problems.join("、")}`);
    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: `${shots}/${vp.name}${path.replace(/[^\w]+/g, "_") || "_home"}.png` });
    }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log(`smoke: ${PAGES.length} ページ × ${VIEWPORTS.length} 画面 / 問題 ${failures.length} / 警告 ${warnings.length}`);
if (warnings.length) console.log(warnings.join("\n"));
if (failures.length) {
  console.log(failures.join("\n"));
  process.exit(1);
}
