import type { Fact } from "@/lib/types";
import { FACT_LABEL, factState, formatDate } from "@/lib/format";
import { Badge } from "./Badge";

type Props<T> = {
  fact: Fact<T>;
  format?: (v: T) => string;
  /** 未確認のときに出す説明（任意） */
  emptyText?: string;
  /** 出典と注記を省いた、一覧向けの短い表示（出典はページ下部にまとめて表示する場合） */
  compact?: boolean;
  /** 出典と注記を、値の下の「出典」の開閉にしまう（スマートフォンで値を先に読ませるため） */
  disclose?: boolean;
};

/** 確認状態つきの値を表示します。未確認の値は推測で埋めず、そのまま「未確認」と表示します */
export function FactValue<T>({ fact, format, emptyText, compact, disclose }: Props<T>) {
  const state = factState(fact);
  if (state === "unknown") {
    return (
      <span className="fact fact--unknown">
        <Badge tone="unknown">{FACT_LABEL.unknown}</Badge>
        {!compact && (fact.note || emptyText) ? <span className="fact__note">{fact.note ?? emptyText}</span> : null}
      </span>
    );
  }
  const text = format ? format(fact.value as T) : String(fact.value);
  return (
    <span className={`fact fact--${state}`}>
      <span className="fact__value">{text}</span>
      {state === "unverified" ? <Badge tone="unverified">{FACT_LABEL.unverified}</Badge> : null}
      {!compact && (fact.source || fact.note) ? (
        disclose ? (
          <details className="fact__more">
            <summary>出典</summary>
            {fact.source ? <Source fact={fact} /> : null}
            {fact.note ? <span className="fact__note">{fact.note}</span> : null}
          </details>
        ) : (
          <>
            {fact.source ? <Source fact={fact} /> : null}
            {fact.note ? <span className="fact__note">{fact.note}</span> : null}
          </>
        )
      ) : null}
    </span>
  );
}

function Source<T>({ fact }: { fact: Fact<T> }) {
  const src = fact.source!;
  return (
    <span className="fact__source">
      出典：
      {src.url ? (
        <a href={src.url} target="_blank" rel="noopener noreferrer">
          {src.title}
        </a>
      ) : (
        src.title
      )}
      {src.checkedAt ? `（${formatDate(src.checkedAt)}確認）` : null}
    </span>
  );
}
