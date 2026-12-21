"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { CourseSummary } from "@/lib/course-moods";
import { PACES, PLAN_MOODS, TIME_OPTIONS, alternatives, formatMinutes, parsePace, suggest, type PlanMoodId } from "@/lib/course-plan";

/**
 * 今日の一本：時間・気分・ペースの3つから、合うコースを最大3本。
 * すべてルールで決める（lib/course-plan.ts）。合うものがなければ、無理に出さず、条件の変え方を示す。
 */
export function CoursePlanner({ courses }: { courses: CourseSummary[] }) {
  const [time, setTime] = useState<number | null>(null);
  const [mood, setMood] = useState<PlanMoodId | null>(null);
  const [pace, setPace] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const customPace = parsePace(custom);
  const minPerKm = pace === "custom" ? customPace : PACES.find((p) => p.id === pace)?.minPerKm ?? null;
  const ready = time != null && mood != null && minPerKm != null;

  const result = useMemo(
    () => (ready ? suggest(courses, { minutes: time!, mood: mood!, minPerKm: minPerKm! }) : []),
    [ready, courses, time, mood, minPerKm],
  );
  const tips = useMemo(() => (ready && !result.length ? alternatives(courses, { minutes: time!, mood: mood!, minPerKm: minPerKm! }) : []), [ready, result, courses, time, mood, minPerKm]);

  return (
    <div className="cp">
      <Step no={1} title="走れる時間">
        {TIME_OPTIONS.map((t) => (
          <Chip key={t.min} on={time === t.min} onClick={() => setTime(t.min)}>
            {t.label}
          </Chip>
        ))}
      </Step>
      <Step no={2} title="今日の気分">
        {PLAN_MOODS.map((m) => (
          <Chip key={m.id} on={mood === m.id} onClick={() => setMood(m.id)}>
            {m.label}
          </Chip>
        ))}
      </Step>
      <Step no={3} title="走るペース">
        {PACES.map((p) => (
          <Chip key={p.id} on={pace === p.id} onClick={() => setPace(p.id)}>
            {p.label}
            <small>{p.minPerKm}分/km</small>
          </Chip>
        ))}
        <Chip on={pace === "custom"} onClick={() => setPace("custom")}>
          自分で指定
        </Chip>
        {pace === "custom" ? (
          <label className="cp__custom">
            1kmあたり
            <input
              type="text"
              inputMode="decimal"
              placeholder="6:30"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              aria-invalid={custom !== "" && customPace == null}
            />
            分
            {custom !== "" && customPace == null ? <span className="cp__err">「6:30」や「7」のように入れてください</span> : null}
          </label>
        ) : null}
      </Step>

      <section className="cp__result" aria-live="polite" aria-labelledby="cp-result">
        <h2 className="cp__h" id="cp-result">
          {ready ? (result.length ? `今日の${result.length === 1 ? "一本" : `${result.length}本`}` : "合うコースが、見つかりませんでした") : "3つ選ぶと、コースが出ます"}
        </h2>
        {result.length ? (
          <ol role="list" className="cp__list">
            {result.map((r) => (
              <li key={r.course.slug}>
                <Link href={`/courses/${r.course.slug}`} className="cp__item">
                  <span className="cp__name">{r.course.name}</span>
                  <span className="cp__nums num">
                    {r.course.km?.toFixed(1)}km・約{formatMinutes(r.minutes)}
                  </span>
                  <span className="cp__why">このコースをおすすめする理由</span>
                  <ul role="list" className="cp__reasons">
                    {r.reasons.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </Link>
              </li>
            ))}
          </ol>
        ) : ready ? (
          <div className="cp__none">
            <p>無理に選ばず、条件を少し変えてみませんか。</p>
            {tips.length ? (
              <ul role="list">
                {tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <p className="cp__rule">
          選び方：気分に合う道のうち、時間に収まるものを選びます。所要時間は「距離 × ペース」に、上り10mごとに1分を足した目安です。周回は何周かで、往復は途中で折り返して時間に合わせます。片道は短くできないので、時間に収まるものだけです。同じくらい合うときは、運営者が実際に走ったコースを先に出します。
        </p>
      </section>
    </div>
  );
}

function Step({ no, title, children }: { no: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="cp__step">
      <legend>
        <span className="cp__no num">STEP {no}</span>
        {title}
      </legend>
      <div className="cf__chips">{children}</div>
    </fieldset>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="cf__chip" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}
