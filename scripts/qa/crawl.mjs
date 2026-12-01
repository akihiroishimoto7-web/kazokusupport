#!/usr/bin/env node
/**
 * リンク切れの点検。サイト内のリンクをたどり、200 以外を報告します（1件でもあれば終了コード 1）。
 *   node scripts/qa/crawl.mjs --base=http://localhost:3100
 */
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const base = String(args.base ?? "http://localhost:3100").replace(/\/$/, "");
const seen = new Set();
const bad = [];
const queue = ["/"];
const assets = new Set(["/sitemap.xml", "/robots.txt", "/manifest.webmanifest", "/og-default.jpg", "/icon.png", "/favicon.ico"]);
while (queue.length) {
  const p = queue.shift();
  if (seen.has(p)) continue;
  seen.add(p);
  const r = await fetch(base + p, { redirect: "manual" });
  if (r.status !== 200) {
    bad.push(`${r.status} ${p}`);
    continue;
  }
  const html = await r.text();
  for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const u = m[1];
    if (u.startsWith("/_next/")) continue;
    if (/\.(jpe?g|png|webp|gpx|webmanifest|xml|txt|ico)$/.test(u)) {
      assets.add(u);
      continue;
    }
    if (!seen.has(u)) queue.push(u);
  }
}
for (const a of assets) {
  const r = await fetch(base + a);
  if (r.status !== 200) bad.push(`${r.status} ${a}`);
}
console.log(`pages ${seen.size} / assets ${assets.size} / broken ${bad.length}`);
if (bad.length) {
  console.log(bad.join("\n"));
  process.exit(1);
}
