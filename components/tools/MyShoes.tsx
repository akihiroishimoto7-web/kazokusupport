"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import type { ShoePurposeId } from "@/lib/types";
import { track } from "@/lib/track";

import { LOCKER_KEY, coverage, parseLocker, rotationNotes, wear, ROLE_LABEL, type LockerRun, type LockerShoe, type Role } from "@/lib/locker";
const RUNLOG_KEY = "rlh-runlog-v1";

export type CatalogItem = {
  slug: string;
  label: string;
  brand: string;
  purposes: ShoePurposeId[];
  /** 公式・承認済み情報源で確認できた、いちばん安い価格（前の世代を含む） */
  deal: { model: string; priceJpy: number; lifecycle: "current" | "previous"; onSale: boolean; checkedAt: string } | null;
};

type Props = { catalog: CatalogItem[]; amebloUrl: string | null; amebloTitle: string };

const today = () => new Date().toISOString().slice(0, 10);
const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

export function MyShoes({ catalog, amebloUrl, amebloTitle }: Props) {
  const [shoes, setShoes] = useState<LockerShoe[]>([]);
  const [runs, setRuns] = useState<LockerRun[]>([]);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({ series: "", label: "", since: "", startKm: "", targetKm: "" });
  const [error, setError] = useState("");
  const [addKm, setAddKm] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      setShoes(parseLocker(localStorage.getItem(LOCKER_KEY)));
      setRuns(JSON.parse(localStorage.getItem(RUNLOG_KEY) ?? "[]"));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(LOCKER_KEY, JSON.stringify(shoes));
    } catch {}
  }, [shoes, ready]);

  const bySlug = useMemo(() => new Map(catalog.map((c) => [c.slug, c])), [catalog]);
  const brands = useMemo(() => [...new Set(catalog.map((c) => c.brand))], [catalog]);
  const cov = coverage(shoes, (s) => bySlug.get(s)?.purposes ?? []);
  const notes = rotationNotes(shoes, cov);
  const active = shoes.filter((s) => !s.retired);
  const retired = shoes.filter((s) => s.retired);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const fromCatalog = form.series && form.series !== "other" ? bySlug.get(form.series) : null;
    const label = (fromCatalog?.label ?? form.label).trim();
    if (!label) return setError("シューズを選ぶか、名前を入れてください。");
    const startKm = form.startKm ? Number(form.startKm) : 0;
    const targetKm = form.targetKm ? Number(form.targetKm) : null;
    if (!(startKm >= 0 && startKm < 20000) || (targetKm !== null && !(targetKm > 0 && targetKm < 20000))) return setError("距離は0〜20000kmの数字で入れてください。");
    setError("");
    setShoes((s) => [...s, { id: crypto.randomUUID(), label, series: fromCatalog?.slug ?? null, since: form.since || today(), startKm, targetKm }]);
    setForm({ series: "", label: "", since: "", startKm: "", targetKm: "" });
    track("locker_add_shoe", { shoe: fromCatalog?.slug ?? "other", count: shoes.length + 1 });
  };
  const update = (id: string, patch: Partial<LockerShoe>) => setShoes((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ shoes, exportedAt: today() }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `my-shoes-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importData = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    try {
      const v = JSON.parse(text);
      const list = parseLocker(JSON.stringify(Array.isArray(v) ? v : v.shoes));
      if (list.length) setShoes(list);
    } catch {
      setError("読み込めないファイルでした。");
    }
  };

  return (
    <div className="locker">
      {/* ------------------------------------------------------------ 走っている靴 */}
      <section aria-labelledby="locker-active">
        <h2 className="locker__h" id="locker-active">
          走っている靴
        </h2>
        {!ready ? (
          <p className="locker__empty">読み込んでいます…</p>
        ) : active.length ? (
          <ul role="list" className="locker__list">
            {active.map((s) => {
              const w = wear(s, runs);
              const c = s.series ? bySlug.get(s.series) : null;
              return (
                <li key={s.id} className={`locker-shoe locker-shoe--${w.state}`}>
                  <div className="locker-shoe__head">
                    <p className="locker-shoe__name latin">{s.label}</p>
                    <p className="locker-shoe__km num">
                      {w.km.toLocaleString("ja-JP")}
                      <span>km</span>
                    </p>
                  </div>
                  {w.ratio !== null ? (
                    <div className="locker-shoe__bar" role="img" aria-label={`目安${s.targetKm}kmの${Math.round(w.ratio * 100)}%`}>
                      <span style={{ width: `${Math.min(w.ratio, 1) * 100}%` }} />
                    </div>
                  ) : null}
                  <p className="locker-shoe__meta">
                    {s.since ? `${s.since.replaceAll("-", ".")}から` : null}
                    {s.targetKm ? `　あなたの目安 ${s.targetKm.toLocaleString("ja-JP")}km` : "　見直しの目安：未設定"}
                  </p>

                  {w.state === "review" ? (
                    <div className="locker-review">
                      <p className="locker-review__t">あなたが決めた目安に近づいています</p>
                      <p>買い替える前に、確かめてみてください。靴底のすり減り、クッションのへたり、走ったあとの脚の違和感。どれも気にならなければ、まだ買い替えなくていいかもしれません。</p>
                      {c ? (
                        <p>
                          同じシリーズを選ぶなら：
                          {c.deal ? (
                            <>
                              {c.deal.model}は、確認できた価格で{yen(c.deal.priceJpy)}
                              {c.deal.lifecycle === "previous" ? "（前の世代）" : ""}
                              {c.deal.onSale ? "・セール" : ""}（{c.deal.checkedAt.replaceAll("-", ".")}確認）。
                            </>
                          ) : null}{" "}
                          <Link href={`/shoes/${c.slug}`} onClick={() => track("locker_click", { to: "series", shoe: c.slug })}>
                            {c.label}のページ
                          </Link>
                        </p>
                      ) : null}
                      <p>
                        <Link href="/tools/shoe-finder" onClick={() => track("locker_click", { to: "finder" })}>
                          別のタイプも考える（シューズ診断）
                        </Link>
                      </p>
                    </div>
                  ) : null}

                  <details className="locker-shoe__edit">
                    <summary>距離を足す・目安を変える</summary>
                    <div className="locker-shoe__row">
                      <label className="field">
                        <span className="field__label">走った距離を足す（km）</span>
                        <input
                          className="input num"
                          inputMode="decimal"
                          value={addKm[s.id] ?? ""}
                          onChange={(e) => setAddKm({ ...addKm, [s.id]: e.target.value })}
                          placeholder="10"
                        />
                      </label>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          const n = Number(addKm[s.id]);
                          if (n > 0 && n < 1000) {
                            update(s.id, { startKm: Math.round((s.startKm + n) * 10) / 10 });
                            setAddKm({ ...addKm, [s.id]: "" });
                            track("locker_log_distance", {});
                          }
                        }}
                      >
                        足す
                      </button>
                    </div>
                    <label className="field">
                      <span className="field__label">見直しの目安（km・自分で決める）</span>
                      <input
                        className="input num"
                        inputMode="numeric"
                        defaultValue={s.targetKm ?? ""}
                        onBlur={(e) => {
                          const n = Number(e.target.value);
                          update(s.id, { targetKm: n > 0 && n < 20000 ? n : null });
                        }}
                      />
                    </label>
                    <p className="locker-shoe__actions">
                      <button type="button" className="link-button" onClick={() => update(s.id, { retired: true })}>
                        引退させる
                      </button>
                      <button type="button" className="link-button" onClick={() => setShoes((x) => x.filter((y) => y.id !== s.id))}>
                        消す
                      </button>
                    </p>
                  </details>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="locker__empty">まだ登録がありません。いま履いている一足から、どうぞ。</p>
        )}
      </section>

      {/* ------------------------------------------------------------ 用途 */}
      {active.length ? (
        <section aria-labelledby="locker-roles" className="locker__roles">
          <h2 className="locker__h" id="locker-roles">
            用途のかたより
          </h2>
          <dl className="locker-roles">
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <div key={r}>
                <dt>{ROLE_LABEL[r]}</dt>
                <dd>{cov[r].length ? cov[r].map((id) => shoes.find((s) => s.id === id)?.label).join("、") : <span className="muted">—</span>}</dd>
              </div>
            ))}
          </dl>
          <ul className="locker-notes">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="spec-help">用途は、サイトで整理しているシリーズの分類から。自由入力の靴は含みません。</p>
        </section>
      ) : null}

      {/* ------------------------------------------------------------ 登録 */}
      <section aria-labelledby="locker-add">
        <h2 className="locker__h" id="locker-add">
          靴を登録する
        </h2>
        <form className="locker-form" onSubmit={add}>
          <label className="field">
            <span className="field__label">シューズ</span>
            <select className="input" value={form.series} onChange={(e) => setForm({ ...form, series: e.target.value })}>
              <option value="">選んでください</option>
              {brands.map((b) => (
                <optgroup key={b} label={b}>
                  {catalog
                    .filter((c) => c.brand === b)
                    .map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                </optgroup>
              ))}
              <option value="other">一覧にない靴（名前を入れる）</option>
            </select>
          </label>
          {form.series === "other" ? (
            <label className="field">
              <span className="field__label">名前</span>
              <input className="input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="例：いつものジョグシューズ" />
            </label>
          ) : null}
          <div className="locker-shoe__row">
            <label className="field">
              <span className="field__label">使い始めた日</span>
              <input type="date" className="input" value={form.since} onChange={(e) => setForm({ ...form, since: e.target.value })} />
            </label>
            <label className="field">
              <span className="field__label">これまでの距離（km）</span>
              <input className="input num" inputMode="decimal" placeholder="0" value={form.startKm} onChange={(e) => setForm({ ...form, startKm: e.target.value })} />
            </label>
          </div>
          <label className="field">
            <span className="field__label">見直しの目安（km・任意）</span>
            <input className="input num" inputMode="numeric" placeholder="自分で決める" value={form.targetKm} onChange={(e) => setForm({ ...form, targetKm: e.target.value })} />
          </label>
          {error ? <p className="pace__error">{error}</p> : null}
          <button type="submit" className="btn btn--solid">
            登録する
          </button>
        </form>
        <p className="spec-help">
          見直しの目安は、走り方・体重・路面で大きく変わるため、このサイトでは決めません。メーカーや販売店の案内、靴の状態、自分の脚の感覚から決めてください。
        </p>
      </section>

      {retired.length ? (
        <section aria-labelledby="locker-retired">
          <h2 className="locker__h" id="locker-retired">
            引退した靴
          </h2>
          <ul role="list" className="locker-retired">
            {retired.map((s) => (
              <li key={s.id}>
                <span className="latin">{s.label}</span>
                <span className="num">{wear(s, runs).km.toLocaleString("ja-JP")}km</span>
                <button type="button" className="link-button" onClick={() => update(s.id, { retired: false })}>
                  戻す
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="locker__data" aria-label="データの保存">
        <p className="rl-privacy">
          記録はこの端末のブラウザにだけ保存されます。サーバーには送りません。
          <Link href="/tools/log">ランニング記録ノート</Link>で「履いたシューズ」を選ぶと、その距離もここに足されます。
        </p>
        <p className="locker__io">
          <button type="button" className="link-button" onClick={exportData}>
            書き出す（バックアップ）
          </button>
          <label className="link-button">
            読み込む
            <input type="file" accept="application/json" hidden onChange={(e) => importData(e.target.files?.[0])} />
          </label>
        </p>
        {amebloUrl ? (
          <p className="spec-help" data-placement="my-shoes">
            セール情報と購入先のまとめは、運営者のアメブロ「
            <a href={amebloUrl} target="_blank" rel="noopener noreferrer">
              {amebloTitle}
            </a>
            」に（広告を含みます）。
          </p>
        ) : null}
      </section>
    </div>
  );
}
