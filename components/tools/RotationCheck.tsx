"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LOCKER_KEY, ROLE_LABEL, parseLocker, type Role } from "@/lib/locker";
import { diagnoseRotation, GOAL_LABEL, WORKOUT_LABEL, type Goal, type RotationInput, type Workouts } from "@/lib/rotation";
import type { ShoeProfile } from "@/lib/shoe-profile";
import { formatYen } from "@/lib/format";

type Owned = RotationInput["owned"][number] & { key: string };

const BUDGETS: [string, number | null][] = [
  ["決めていない", null],
  ["1万円まで", 10000],
  ["1万5千円まで", 15000],
  ["2万円まで", 20000],
  ["3万円まで", 30000],
];

/** 履き分け診断。マイシューズに登録した靴があれば、それを読み込んで始める（読むだけ。書き換えない） */
export function RotationCheck({ profiles, brands }: { profiles: ShoeProfile[]; brands: Record<string, string> }) {
  const series = useMemo(() => profiles.filter((p) => p.lifecycle !== "previous"), [profiles]);
  const [owned, setOwned] = useState<Owned[]>([]);
  const [fromLocker, setFromLocker] = useState(0);
  const [add, setAdd] = useState("");
  const [runsPerWeek, setRuns] = useState(3);
  const [monthlyKm, setKm] = useState(80);
  const [workouts, setWorkouts] = useState<Workouts>("none");
  const [goal, setGoal] = useState<Goal>("health");
  const [budget, setBudget] = useState<number | null>(null);
  const [pace, setPace] = useState("");

  useEffect(() => {
    try {
      const list = parseLocker(localStorage.getItem(LOCKER_KEY)).filter((s) => !s.retired);
      if (list.length) {
        setOwned(list.map((s) => ({ key: s.id, label: s.label, series: s.series })));
        setFromLocker(list.length);
      }
    } catch {
      /* 保存領域が使えなくても、手で選べば動く */
    }
  }, []);

  const r = useMemo(() => diagnoseRotation({ owned, runsPerWeek, monthlyKm, workouts, goal, budget }, profiles), [owned, runsPerWeek, monthlyKm, workouts, goal, budget, profiles]);

  const addShoe = (id: string) => {
    const p = series.find((x) => x.series === id);
    if (!p || owned.some((o) => o.series === id)) return;
    setOwned([...owned, { key: `${id}-${Date.now()}`, label: `${brands[p.brand]} ${p.name}`, series: id }]);
    setAdd("");
  };

  return (
    <div className="rot">
      <section className="rot__step" aria-labelledby="rot-owned">
        <h2 id="rot-owned" className="ns__label">
          <span className="lab-no">01</span>持っている靴
        </h2>
        {fromLocker ? <p className="spec-help">マイシューズに登録した{fromLocker}足を読み込みました（ここでの変更は、マイシューズには保存されません）。</p> : null}
        {owned.length ? (
          <ul role="list" className="rot__owned">
            {owned.map((o) => (
              <li key={o.key}>
                <span className="latin">{o.label}</span>
                <button type="button" className="rot__remove" onClick={() => setOwned(owned.filter((x) => x.key !== o.key))} aria-label={`${o.label}を外す`}>
                  外す
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <label className="sr-only" htmlFor="rot-add">
          靴を加える
        </label>
        <select id="rot-add" className="ns__select" value={add} onChange={(e) => addShoe(e.target.value)}>
          <option value="">靴を加える…</option>
          {Object.entries(brands).map(([id, name]) => (
            <optgroup key={id} label={name}>
              {series
                .filter((p) => p.brand === id)
                .map((p) => (
                  <option key={p.series} value={p.series}>
                    {p.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <p className="spec-help">
          一覧にない靴は、<Link href="/tools/my-shoes">マイシューズ</Link>に登録すると、距離と一緒に管理できます。
        </p>
      </section>

      <section className="rot__step" aria-labelledby="rot-how">
        <h2 id="rot-how" className="ns__label">
          <span className="lab-no">02</span>走り方
        </h2>
        <div className="rot__grid">
          <label>
            <span>週に走る回数</span>
            <select value={runsPerWeek} onChange={(e) => setRuns(+e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n}回
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>月の距離</span>
            <select value={monthlyKm} onChange={(e) => setKm(+e.target.value)}>
              {[20, 50, 80, 100, 150, 200, 300].map((n) => (
                <option key={n} value={n}>
                  {n === 300 ? "300km以上" : `約${n}km`}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>ふだんのペース（1kmあたり）</span>
            <select value={pace} onChange={(e) => setPace(e.target.value)}>
              <option value="">わからない</option>
              <option value="fast">5分より速い</option>
              <option value="mid">5〜6分台</option>
              <option value="slow">7分より遅い</option>
            </select>
          </label>
          <label>
            <span>速い練習（インターバルなど）</span>
            <select value={workouts} onChange={(e) => setWorkouts(e.target.value as Workouts)}>
              {(Object.keys(WORKOUT_LABEL) as Workouts[]).map((k) => (
                <option key={k} value={k}>
                  {WORKOUT_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>目標</span>
            <select value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
              {(Object.keys(GOAL_LABEL) as Goal[]).map((k) => (
                <option key={k} value={k}>
                  {GOAL_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>予算</span>
            <select value={budget ?? ""} onChange={(e) => setBudget(e.target.value ? +e.target.value : null)}>
              {BUDGETS.map(([l, v]) => (
                <option key={l} value={v ?? ""}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="rot__result" aria-live="polite" aria-labelledby="rot-answer">
        <h2 id="rot-answer" className="ns__label">
          <span className="lab-no">03</span>答え
        </h2>
        {owned.length ? (
          <p className={`rot__verdict${r.enough ? " is-enough" : ""}`}>
            {r.enough ? "買い足し不要です。いまの靴で、この走り方は足りています。" : `「${r.missing.map((m) => ROLE_LABEL[m]).join("」「")}」に向く靴がありません。`}
          </p>
        ) : null}

        <dl className="rot__cover">
          {(r.needed as Role[]).map((role) => (
            <div key={role}>
              <dt>{ROLE_LABEL[role]}</dt>
              <dd>{r.coverage[role].length ? r.coverage[role].join("、") : <span className="muted">なし</span>}</dd>
            </div>
          ))}
        </dl>

        {owned.length ? (
          <div className="shoe__sub">
            <h3>使い分けの例</h3>
            <ul className="rot__plan">
              {r.plan.map((p) => (
                <li key={p.day}>
                  <span>{p.day}</span>
                  <span className="latin">{p.shoe}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {r.notes.length ? (
          <ul className="rot__notes">
            {r.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        ) : null}

        {!r.enough && r.candidates.some((c) => c.items.length) ? (
          <div className="shoe__sub">
            <h3>足りない役割の候補（公式価格の安い順）</h3>
            {r.candidates.map((c) =>
              c.items.length ? (
                <div key={c.role} className="rot__cands">
                  <p className="gen-card__label">{ROLE_LABEL[c.role]}</p>
                  <ul role="list">
                    {c.items.map((p) => (
                      <li key={p.id}>
                        <Link href={`/shoes/${p.series}`}>
                          <span className="latin">
                            {brands[p.brand]} {p.name}
                          </span>
                          {p.lifecycle === "previous" ? <span className="muted">（前の世代）</span> : null}
                        </Link>
                        <span className="rot__price">{formatYen(p.priceJpy!)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            <p className="spec-help">価格はメーカー公式の通常価格（税込）です。順番に、広告の報酬は関係しません。</p>
          </div>
        ) : null}

        <details className="rot__rules">
          <summary>この診断のルール</summary>
          <ul>
            <li>ふだんのジョグ用の靴は、いつも必要とします。</li>
            <li>月100km以上、またはハーフ・フルが目標なら、長い距離・クッション向きの靴も必要とします。</li>
            <li>速い練習を毎週する、または記録を縮めたくて速い練習をするなら、速い練習向きの靴も必要とします。</li>
            <li>靴の役割は、メーカーの製品分類をもとにした編集部の分類で決めています。長い距離向きの靴は、ふだんのジョグにも数えます。</li>
            <li>ペースは、いまは答えに使っていません（参考として聞いています）。</li>
          </ul>
        </details>
      </section>
    </div>
  );
}
