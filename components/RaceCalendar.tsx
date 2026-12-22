import { events } from "@/content/events";
import checks from "@/data/events/checks.json";
import { confirmedAt, entryState, needsCheck, splitEvents, todayJst, type EventChecks, type RunEvent } from "@/lib/events";
import { eventJsonLd } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import { JsonLd } from "./JsonLd";

const C = checks as unknown as EventChecks;
const WEEK = ["日", "月", "火", "水", "木", "金", "土"];
const parts = (iso: string) => ({ d: Number(iso.slice(8, 10)), w: WEEK[new Date(`${iso}T00:00:00Z`).getUTCDay()] });

function Item({ e, today }: { e: RunEvent; today: string }) {
  const s = parts(e.start);
  const end = e.end ? parts(e.end) : null;
  const check = C.events[e.id];
  const stale = needsCheck(e, check, C.ranAt, today);
  const entry = entryState(e, today);
  return (
    <li className="cal__item">
      <p className="cal__date">
        <time dateTime={e.start}>
          <span className="cal__d num">{s.d}</span>
          <span className="cal__w">{end ? `${s.w}・${end.w}` : s.w}</span>
        </time>
      </p>
      <div className="cal__body">
        <h4 className="cal__name">
          <a href={e.url} target="_blank" rel="noopener noreferrer">
            {e.name}
          </a>
        </h4>
        <p className="cal__place">
          {e.city}　{e.place}
        </p>
        <p className="cal__dist">{e.distances.join("・")}</p>
        {stale ? (
          <p className="cal__entry cal__entry--soon">要確認。公式の記載が変わったか、しばらく確かめられていません。申し込む前に公式サイトを見てください。</p>
        ) : entry ? (
          <p className={`cal__entry cal__entry--${entry.tone}`}>{entry.label}</p>
        ) : null}
        {!stale && entry && entry.tone !== "closed" && e.entry?.limited ? <p className="cal__note">{e.entry.limited}</p> : null}
        {e.note ? <p className="cal__note">{e.note}</p> : null}
        {e.traffic ? (
          <p className="cal__traffic">
            {e.traffic.text}
            <a href={e.traffic.url} target="_blank" rel="noopener noreferrer">
              {e.traffic.name}の案内
            </a>
          </p>
        ) : null}
        <p className="cal__src">
          出典：
          {e.sources.map((x, i) => (
            <span key={x.url}>
              {i ? "、" : ""}
              <a href={x.url} target="_blank" rel="noopener noreferrer">
                {x.name}
              </a>
            </span>
          ))}
          （{formatDate(confirmedAt(e, check))}確認）
        </p>
      </div>
    </li>
  );
}

/** 走る暦：これからの大会を月ごとに。終わった大会は、下に記録として残す */
export function RaceCalendar() {
  const today = todayJst();
  const { months, past } = splitEvents(events, today);
  const sure = months.flatMap((m) => m.events).filter((e) => !needsCheck(e, C.events[e.id], C.ranAt, today));
  return (
    <section className="wrap hub__section cal" aria-labelledby="calendar">
      {sure.length ? <JsonLd data={sure.map(eventJsonLd)} /> : null}
      <h2 className="cal__title" id="calendar">
        走る暦
      </h2>
      <p className="cal__lede">
        広島県内の大会と、走る人に関わる交通規制。主催者か公的機関のページで、原文を確かめられたものだけを載せています。県内のすべての大会ではありません。申し込む前に、公式サイトをもう一度。
      </p>
      {months.length ? (
        months.map((m) => (
          <div key={m.key} className="cal__month">
            <h3 className="cal__m">
              <span className="num">{m.month}</span>月<span className="cal__y num">{m.year}</span>
            </h3>
            <ol role="list" className="cal__list">
              {m.events.map((e) => (
                <Item key={e.id} e={e} today={today} />
              ))}
            </ol>
          </div>
        ))
      ) : (
        <p className="cal__lede">いま、公式ページで確かめられている大会はありません。</p>
      )}
      {past.length ? (
        <details className="cal__past">
          <summary>終わった大会</summary>
          <ul role="list">
            {past.map((e) => (
              <li key={e.id}>
                <time dateTime={e.start}>{formatDate(e.start)}</time>
                <a href={e.url} target="_blank" rel="noopener noreferrer">
                  {e.name}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
