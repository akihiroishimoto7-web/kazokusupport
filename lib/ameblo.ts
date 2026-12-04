import "server-only";
import { social } from "@/content/social";
import archive from "@/data/ameblo/entries.json";

import { parseAmebloRss, type AmebloEntry } from "./ameblo-parse";

export type { AmebloEntry };

type Archived = { url: string; title: string; date: string; image?: string };

/**
 * アメブロの記事：公式のRSS（最新10件、1時間ごとに更新）と、
 * 記事一覧から蓄積した記録（data/ameblo/entries.json、週1回更新）を合わせて、新しい順に返す。
 * RSS が取れなくても、記録だけで動く。
 */
export async function getAmebloEntries(limit = 20): Promise<AmebloEntry[]> {
  if (process.env.SOCIAL_SAMPLE === "1") return sampleAmeblo();
  const id = social.ameblo.amebaId;
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return [];
  const live = await fetchRss(id);
  const stored = (archive.amebaId === id ? (archive.entries as Archived[]) : [])
    .filter((e) => e.url.startsWith(`https://ameblo.jp/${id}/`))
    .map((e): AmebloEntry => ({ title: e.title, url: e.url, date: e.date, summary: "", ...(e.image ? { image: e.image } : {}) }));
  const byUrl = new Map(stored.map((e) => [e.url, e]));
  // RSS の方が新しい（要約もある）ので上書き
  for (const e of live) byUrl.set(e.url, { ...byUrl.get(e.url), ...e });
  return [...byUrl.values()].sort((a, b) => b.date.localeCompare(a.date) || b.url.localeCompare(a.url)).slice(0, limit);
}

async function fetchRss(id: string): Promise<AmebloEntry[]> {
  try {
    const res = await fetch(`https://rssblog.ameba.jp/${id}/rss20.xml`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    return parseAmebloRss(await res.text(), id);
  } catch {
    return [];
  }
}

/** 表示確認用のサンプル（ローカルで SOCIAL_SAMPLE=1 のときだけ。本番では使いません） */
function sampleAmeblo(): AmebloEntry[] {
  return [1, 2, 3].map((n) => ({
    title: `表示確認用のサンプル記事タイトル ${n}`,
    url: "https://ameblo.jp/",
    date: `2026-11-2${n}`,
    summary: "アメブロのRSSから取得した本文の冒頭が、ここに70文字ほど表示されます。",
  }));
}
