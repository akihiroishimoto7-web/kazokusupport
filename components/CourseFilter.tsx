"use client";
import { Children, useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { DISTANCE_BANDS, MOODS, RELIABILITY, type MoodId, type Reliability } from "@/lib/course-moods";
import type { CourseMapItem } from "@/lib/course-stats";

// 地図は「地図」を選んだときだけ読み込む（一覧だけ見る人に、地図の重さを負わせない）
const CourseMap = dynamic(() => import("./CourseMap"), { ssr: false, loading: () => <div className="cm__map cm__map--loading">地図を読み込んでいます…</div> });

export type FilterMeta = { slug: string; moods: MoodId[]; km: number | null; wards: string[]; reliability: Reliability };

/**
 * コース図鑑の絞り込み。一覧そのものはサーバーで描いたもの（children）を、条件に合うものだけ残す。
 * 何も選ばなければ全件（検索エンジンにも全件が見える）。
 * 気分を選ぶと、各コースの「この気分に合う理由」が表示される（理由は各項目の中に data-mood つきで入っている）。
 */
export function CourseFilter({ meta, wards, mapItems, children }: { meta: FilterMeta[]; wards: string[]; mapItems: CourseMapItem[]; children: ReactNode }) {
  const [view, setView] = useState<"list" | "map">("list");
  const [mood, setMood] = useState<MoodId | null>(null);
  const [band, setBand] = useState<string | null>(null);
  const [ward, setWard] = useState<string | null>(null);
  const [rel, setRel] = useState<Reliability | null>(null);
  const items = Children.toArray(children);

  const visible = useMemo(
    () =>
      meta.map((m) => {
        if (mood && !m.moods.includes(mood)) return false;
        if (band) {
          const b = DISTANCE_BANDS.find((x) => x.id === band)!;
          if (m.km == null || m.km < b.min || m.km >= b.max) return false;
        }
        if (ward && !m.wards.includes(ward)) return false;
        if (rel && m.reliability !== rel) return false;
        return true;
      }),
    [meta, mood, band, ward, rel],
  );
  const count = visible.filter(Boolean).length;
  const any = Boolean(mood || band || ward || rel);

  return (
    <div className="cf" data-mood={mood ?? undefined}>
      <div className="cf__panel">
        <p className="cf__ask" id="cf-ask">
          今日は、どんな気分で走りたいですか。
        </p>
        <Chips label="気分" labelledBy="cf-ask" options={MOODS.map((m) => ({ id: m.id, label: m.label }))} value={mood} onChange={(v) => setMood(v as MoodId | null)} />
        <details className="cf__more" open={Boolean(band || ward || rel) || undefined}>
          <summary>距離・エリア・確かめ方で絞る</summary>
          <Chips label="距離" options={DISTANCE_BANDS.map((b) => ({ id: b.id, label: b.label }))} value={band} onChange={setBand} />
          <Chips label="エリア" options={wards.map((w) => ({ id: w, label: w }))} value={ward} onChange={setWard} />
          <Chips
            label="確かめ方"
            options={(Object.keys(RELIABILITY) as Reliability[]).map((k) => ({ id: k, label: RELIABILITY[k].label }))}
            value={rel}
            onChange={(v) => setRel(v as Reliability | null)}
          />
        </details>
        <p className="cf__count" aria-live="polite">
          {any ? (
            <>
              <span>
                {meta.length}コースのうち、<span className="num">{count}</span>コース
              </span>
              <button
                type="button"
                className="cf__reset"
                onClick={() => {
                  setMood(null);
                  setBand(null);
                  setWard(null);
                  setRel(null);
                }}
              >
                条件を外す
              </button>
            </>
          ) : (
            <span>{meta.length}コース</span>
          )}
        </p>
      </div>
      <div className="cf__views" role="group" aria-label="表示の切り替え">
        {(["list", "map"] as const).map((v) => (
          <button key={v} type="button" className="cf__view" aria-pressed={view === v} onClick={() => setView(v)}>
            {v === "list" ? "一覧" : "地図"}
          </button>
        ))}
      </div>
      {view === "map" ? <CourseMap items={mapItems.filter((_, i) => visible[i])} /> : null}
      <ul role="list" className="cx-list" hidden={view === "map"}>
        {items.map((child, i) => (visible[i] ? <li key={meta[i]!.slug}>{child}</li> : null))}
      </ul>
      {count === 0 ? <p className="cf__empty">この条件に合うコースは、まだありません。条件をひとつ外してみてください。</p> : null}
    </div>
  );
}

function Chips({
  label,
  labelledBy,
  options,
  value,
  onChange,
}: {
  label: string;
  labelledBy?: string;
  options: { id: string; label: string }[];
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  return (
    <div className="cf__group" role="group" aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy}>
      {labelledBy ? null : <span className="cf__label">{label}</span>}
      <div className="cf__chips">
        {options.map((o) => (
          <button key={o.id} type="button" className="cf__chip" aria-pressed={value === o.id} onClick={() => onChange(value === o.id ? null : o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
