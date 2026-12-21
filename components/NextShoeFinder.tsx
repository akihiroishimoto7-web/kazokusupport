"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { nextShoe, WISHES, type WishId } from "@/lib/next-shoe";
import type { ShoeProfile } from "@/lib/shoe-profile";

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

/** 次の一足を、今の一足から。今のシューズと希望を選ぶと、候補を最大5足（lib/next-shoe.ts のルール） */
export function NextShoeFinder({ profiles, brands }: { profiles: ShoeProfile[]; brands: Record<string, string> }) {
  const [curId, setCurId] = useState("");
  const [wish, setWish] = useState<WishId | null>(null);
  // 詳細ページの「次の一足を探す」から来たとき（?from=シリーズ）は、そのシューズを選んだ状態で始める
  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get("from");
    if (!from) return;
    const hit = profiles.find((p) => p.series === from && p.lifecycle !== "previous") ?? profiles.find((p) => p.id === from);
    if (hit) setCurId(hit.id);
  }, [profiles]);
  const cur = profiles.find((p) => p.id === curId) ?? null;
  const answer = useMemo(() => (cur && wish ? nextShoe(cur, wish, profiles) : null), [cur, wish, profiles]);
  const byBrand = useMemo(() => {
    const m = new Map<string, ShoeProfile[]>();
    for (const p of profiles) m.set(p.brand, [...(m.get(p.brand) ?? []), p]);
    return [...m.entries()];
  }, [profiles]);

  return (
    <div className="ns">
      <div className="ns__step">
        <label className="ns__label" htmlFor="ns-cur">
          <span className="cp__no num">STEP 1</span>いま履いているシューズ
        </label>
        <select id="ns-cur" className="ns__select" value={curId} onChange={(e) => setCurId(e.target.value)}>
          <option value="">選んでください</option>
          {byBrand.map(([b, list]) => (
            <optgroup key={b} label={brands[b] ?? b}>
              {list.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.lifecycle === "previous" ? "（一つ前の世代）" : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {cur ? (
          <p className="ns__cur">
            {cur.priceJpy != null ? `定価 ${yen(cur.priceJpy)}` : "定価は未確認"}・{cur.weight ? cur.weight.label : "重さは未確認"}
          </p>
        ) : null}
      </div>
      <fieldset className="cp__step">
        <legend>
          <span className="cp__no num">STEP 2</span>次の一足に、望むこと
        </legend>
        <div className="cf__chips">
          {WISHES.map((w) => (
            <button key={w.id} type="button" className="cf__chip" aria-pressed={wish === w.id} onClick={() => setWish(w.id)}>
              {w.label}
            </button>
          ))}
        </div>
      </fieldset>

      <section className="cp__result" aria-live="polite" aria-labelledby="ns-result">
        <h2 className="cp__h" id="ns-result">
          {!cur || !wish ? "2つ選ぶと、候補が出ます" : answer?.results.length ? `候補 ${answer.results.length}足` : "候補は出せませんでした"}
        </h2>
        <p className="ns__first">いまのシューズに痛みや不満がなければ、買い替える必要はありません。すり減りや、走ったあとの違和感が出てからで十分です。</p>
        {answer?.note ? <p className="ns__note">{answer.note}</p> : null}
        {answer?.results.length ? (
          <ol role="list" className="ns__list">
            {answer.results.map((r) => (
              <li key={r.p.id} className="ns__item">
                <p className="ns__name">
                  <Link href={`/shoes/${r.p.series}`}>{r.p.name}</Link>
                  {r.p.lifecycle === "previous" ? <span className="ns__tag">一つ前の世代</span> : null}
                </p>
                <p className="ns__reason">{r.reason}</p>
                <dl className="ns__nums">
                  <div>
                    <dt>価格差（定価）</dt>
                    <dd>
                      {r.priceDiff == null ? "比べられません" : r.priceDiff === 0 ? "同じ" : `${r.priceDiff > 0 ? "+" : "−"}${yen(Math.abs(r.priceDiff))}`}
                    </dd>
                  </div>
                  <div>
                    <dt>重量差</dt>
                    <dd>
                      {r.weightDiff == null
                        ? "比べられません（計測条件が違う、または未確認）"
                        : r.weightDiff === 0
                          ? "同じ"
                          : `${r.weightDiff > 0 ? "+" : "−"}${Math.abs(r.weightDiff)}g`}
                    </dd>
                  </div>
                </dl>
                {r.diffs.length ? <Row label="今との違い" items={r.diffs} /> : null}
                {r.same.length ? <Row label="変わらないところ" items={r.same} /> : null}
                {r.cautions.length ? <Row label="注意点" items={r.cautions} warn /> : null}
              </li>
            ))}
          </ol>
        ) : null}
        {answer?.basis ? <p className="cp__rule">{answer.basis} 順位に、広告の報酬は一切関係しません。</p> : null}
      </section>
    </div>
  );
}

function Row({ label, items, warn }: { label: string; items: string[]; warn?: boolean }) {
  return (
    <div className={`ns__row ${warn ? "ns__row--warn" : ""}`}>
      <p className="ns__row-label">{label}</p>
      <ul role="list">
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}
