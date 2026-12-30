/** 走る暦：状態の判定（純粋関数。別名インポートなし。スクリプトとテストからも読み込む） */

export type EventSource = {
  url: string;
  name: string;
  /** ページにそのまま書かれている言葉。週1回、まだ書かれているかを確かめる */
  evidence: string[];
};

export type RunEvent = {
  id: string;
  name: string;
  /** YYYY-MM-DD */
  start: string;
  end?: string;
  /** race … 走る大会 ／ watch … 見る大会 */
  kind?: "race" | "watch";
  city: string;
  place: string;
  distances: string[];
  url: string;
  /**
   * closesOn：原文に書かれた締切の日。
   * atMidnight：原文が「◯月◯日 00:00」のように、その日の0時に締め切る書き方のとき true（申し込めるのは前の日まで）
   */
  entry?: { closesOn?: string; atMidnight?: boolean; full?: boolean; limited?: string };
  traffic?: { text: string; url: string; name: string };
  note?: string;
  sources: EventSource[];
  /** 人か AI が、原文を読んで確かめた日 */
  checkedAt: string;
};

/** data/events/checks.json（npm run events:check が書く） */
export type EventCheck = {
  /** 最後に、根拠の言葉がすべてページにあると確かめられた日 */
  okAt: string | null;
  /** 根拠の言葉が消えていた、または中止・延期の知らせが増えていた */
  changed?: string[];
};
export type EventChecks = { ranAt: string | null; events: Record<string, EventCheck> };

/** 何日確かめられなければ「要確認」にするか（週1回の点検が3回続けて失敗したら） */
export const STALE_DAYS = 22;

const DAY = 86400000;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
export const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

/** 日本時間の今日 */
export const todayJst = (now = Date.now()) => new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);

export const isPast = (e: RunEvent, today: string) => (e.end ?? e.start) < today;

/** 最後に内容を確かめた日（人が読んだ日と、自動の点検の新しいほう） */
export function confirmedAt(e: RunEvent, check?: EventCheck) {
  return check?.okAt && check.okAt > e.checkedAt ? check.okAt : e.checkedAt;
}

/** 公式の記載が変わった、または長く確かめられていない。原文を読み直した日が点検より新しければ、解消とみなす */
export function needsCheck(e: RunEvent, check: EventCheck | undefined, ranAt: string | null, today: string) {
  if (isPast(e, today)) return false;
  if (check?.changed?.length && (!ranAt || e.checkedAt <= ranAt)) return true;
  return daysBetween(confirmedAt(e, check), today) > STALE_DAYS;
}

export type EntryState = { tone: "open" | "soon" | "closed" | "plain"; label: string };

const md = (iso: string) => `${Number(iso.slice(5, 7))}月${Number(iso.slice(8, 10))}日`;

export function entryState(e: RunEvent, today: string): EntryState | null {
  if (e.kind === "watch") return null;
  const en = e.entry;
  if (en?.full) return { tone: "closed", label: "定員に達しました" };
  if (!en?.closesOn) return { tone: "plain", label: "申込は公式サイトで確認" };
  // 0時に締め切るときは、申し込める最後の日はその前の日
  const last = en.atMidnight ? addDays(en.closesOn, -1) : en.closesOn;
  const at = en.atMidnight ? `${Number(en.closesOn.slice(8, 10))}日0時締切` : "";
  const paren = (...xs: string[]) => (xs.filter(Boolean).length ? `（${xs.filter(Boolean).join("・")}）` : "");
  if (last < today) return { tone: "closed", label: "申込は終わりました" };
  const left = daysBetween(today, last);
  if (left === 0) return { tone: "soon", label: `申込は今日まで${paren(at)}` };
  if (left <= 14) return { tone: "soon", label: `申込は${md(last)}まで${paren(at, `あと${left}日`)}` };
  return { tone: "open", label: `申込は${md(last)}まで${paren(at)}` };
}

export function splitEvents(events: RunEvent[], today: string) {
  const sorted = [...events].sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  const months: { key: string; year: number; month: number; events: RunEvent[] }[] = [];
  for (const e of sorted.filter((x) => !isPast(x, today))) {
    const key = e.start.slice(0, 7);
    let m = months.find((x) => x.key === key);
    if (!m) months.push((m = { key, year: Number(key.slice(0, 4)), month: Number(key.slice(5)), events: [] }));
    m.events.push(e);
  }
  return { months, past: sorted.filter((x) => isPast(x, today)).reverse() };
}

/* ------------------------------------------------------------ 点検（文章の照合） */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** HTML を本文だけにして、全角・半角と空白の違いをなくす */
export function normalizeText(html: string) {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .normalize("NFKC")
    .replace(/[\s\u200b]+/g, "")
    .replace(/[〜~–—]/g, "-");
}

const CANCEL = /(開催中止|大会中止|中止のお知らせ|延期のお知らせ|中止が決定|中止を決定|中止となりました|中止いたします|延期となりました|延期いたします|EVENTCANCELLED|EVENTCANCELED)/gi;

/** 根拠の言葉のうち見つからないもの。中止・延期の知らせがあれば、それも返す */
export function missingEvidence(html: string, evidence: string[]) {
  const text = normalizeText(html);
  return evidence.filter((x) => !text.includes(normalizeText(x)));
}
/** ほかの大会の話が入る場所（申込ページのレビュー欄と「他のイベント」）は見ない */
export function cancelNotices(html: string) {
  const text = normalizeText(html)
    .replace(/過去のレビュー[\s\S]*?レビューをもっと見る/, "")
    .replace(/この主催者の他のイベント[\s\S]*$/, "");
  return [...new Set([...text.matchAll(CANCEL)].map((m) => m[1]!))].sort();
}
