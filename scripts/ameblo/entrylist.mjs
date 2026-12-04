/**
 * アメブロの記事一覧ページ（entrylist）を読み取る純粋関数。テストから直接読み込めます。
 * ページに埋め込まれた記事データ（entry_id・entry_title・entry_created_datetime など）だけを使い、
 * 公開中（publish_flg: "open"）の記事に限ります。本文は読みません。
 */
export function parseEntryList(html, amebaId) {
  const out = [];
  const seen = new Set();
  const re = /\{"blog_id":\d+[^{}]*?"entry_id":(\d+)[^{}]*?\}/g;
  for (const m of html.matchAll(re)) {
    let o;
    try {
      o = JSON.parse(m[0]);
    } catch {
      continue;
    }
    if (o.publish_flg !== "open" || !o.entry_title || !o.entry_created_datetime) continue;
    const id = String(o.entry_id);
    if (seen.has(id)) continue;
    seen.add(id);
    const img = typeof o.image_url === "string" && o.image_url.startsWith("/user_images/") ? `https://stat.ameba.jp${o.image_url}` : undefined;
    out.push({
      url: `https://ameblo.jp/${amebaId}/entry-${id}.html`,
      title: o.entry_title.trim(),
      date: String(o.entry_created_datetime).slice(0, 10),
      ...(o.theme_name ? { theme: o.theme_name } : {}),
      ...(img ? { image: img } : {}),
    });
  }
  return out;
}

/** 既存の記録に新しい記事を足す（同じURLはタイトル・テーマ・画像を新しい値に）。新しい順 */
export function mergeEntries(prev, next) {
  const map = new Map(prev.map((e) => [e.url, e]));
  for (const e of next) map.set(e.url, { ...map.get(e.url), ...e });
  return [...map.values()].sort((a, b) => b.date.localeCompare(a.date) || b.url.localeCompare(a.url));
}
