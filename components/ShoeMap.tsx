"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ShoeProfile } from "@/lib/shoe-profile";
import { formatYen } from "@/lib/format";

type Axis = "weight-price" | "stack-drop";
type PriceBand = "all" | "u12" | "12to18" | "18to25" | "o25";

const AXES: Record<
  Axis,
  {
    label: string;
    x: string;
    y: string;
    xv: (p: ShoeProfile) => number | null;
    yv: (p: ShoeProfile) => number | null;
    xf: (v: number) => string;
    yf: (v: number) => string;
  }
> = {
  "weight-price": {
    label: "重さ × 価格",
    x: "重量（g）→ 重い",
    y: "公式価格（税込）→ 高い",
    xv: (p) => p.weight?.g ?? null,
    yv: (p) => p.priceJpy,
    xf: (v) => `${v}g`,
    yf: (v) => `${Math.round(v / 1000)}千円`,
  },
  "stack-drop": {
    label: "かかとの厚さ × ドロップ",
    x: "かかとの厚さ（mm）→ 厚い",
    y: "ドロップ（mm）→ 大きい",
    xv: (p) => p.stackHeelMm,
    yv: (p) => p.dropMm,
    xf: (v) => `${v}mm`,
    yf: (v) => `${v}mm`,
  },
};

const BANDS: Record<PriceBand, [string, number, number]> = {
  all: ["すべての価格", 0, Infinity],
  u12: ["1万2千円未満", 0, 12000],
  "12to18": ["1万2千〜1万8千円", 12000, 18000],
  "18to25": ["1万8千〜2万5千円", 18000, 25000],
  o25: ["2万5千円以上", 25000, Infinity],
};

const W = 640;
const H = 420;
const PAD = { l: 56, r: 16, t: 16, b: 44 };

function ticks(min: number, max: number, n = 5) {
  const step = (max - min) / n;
  const mag = 10 ** Math.floor(Math.log10(step));
  const nice = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= step) ?? step;
  const out: number[] = [];
  for (let v = Math.ceil(min / nice) * nice; v <= max; v += nice) out.push(Math.round(v * 100) / 100);
  return out;
}

/**
 * ポジショニングマップ。メーカーなどの出典で確認できた数値だけを置く（点数・推測の位置は使わない）。
 * 点をタップすると、そのシューズの要約と詳細ページへのリンクが出る。
 */
export function ShoeMap({
  profiles,
  brands,
  purposes,
}: {
  profiles: ShoeProfile[];
  brands: Record<string, string>;
  purposes: { id: string; title: string }[];
}) {
  const [axis, setAxis] = useState<Axis>("weight-price");
  const [brand, setBrand] = useState("all");
  const [band, setBand] = useState<PriceBand>("all");
  const [purpose, setPurpose] = useState("all");
  const [withPrev, setWithPrev] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const A = AXES[axis];

  const base = profiles.filter((p) => (withPrev ? true : p.lifecycle !== "previous") && A.xv(p) != null && A.yv(p) != null);
  const pts = base.filter((p) => {
    const [, lo, hi] = BANDS[band];
    if (brand !== "all" && p.brand !== brand) return false;
    if (purpose !== "all" && !p.purposes.includes(purpose as never)) return false;
    if (band !== "all" && (p.priceJpy == null || p.priceJpy < lo || p.priceJpy >= hi)) return false;
    return true;
  });
  const missing = profiles.filter((p) => (withPrev ? true : p.lifecycle !== "previous") && (A.xv(p) == null || A.yv(p) == null));

  // 軸の範囲は、絞り込み前の全体でそろえる（絞り込んでも位置が動かないように）
  const dom = useMemo(() => {
    const xs = base.map((p) => A.xv(p)!);
    const ys = base.map((p) => A.yv(p)!);
    if (!xs.length) return null;
    const padX = (Math.max(...xs) - Math.min(...xs)) * 0.08 || 10;
    const padY = (Math.max(...ys) - Math.min(...ys)) * 0.08 || 10;
    return {
      x0: Math.min(...xs) - padX,
      x1: Math.max(...xs) + padX,
      y0: Math.max(0, Math.min(...ys) - padY),
      y1: Math.max(...ys) + padY,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [axis, withPrev, profiles]);

  const sx = (v: number) => (dom ? PAD.l + ((v - dom.x0) / (dom.x1 - dom.x0)) * (W - PAD.l - PAD.r) : 0);
  const sy = (v: number) => (dom ? H - PAD.b - ((v - dom.y0) / (dom.y1 - dom.y0)) * (H - PAD.t - PAD.b) : 0);
  const picked = pts.find((p) => p.id === sel) ?? null;

  return (
    <div className="smap">
      <div className="smap__controls">
        <div className="smap__axes" role="group" aria-label="軸">
          {(Object.keys(AXES) as Axis[]).map((k) => (
            <button
              key={k}
              type="button"
              className="cf__chip"
              aria-pressed={axis === k}
              onClick={() => {
                setAxis(k);
                setSel(null);
              }}
            >
              {AXES[k].label}
            </button>
          ))}
        </div>
        <div className="smap__filters">
          <label>
            <span>メーカー</span>
            <select value={brand} onChange={(e) => setBrand(e.target.value)}>
              <option value="all">すべて</option>
              {Object.entries(brands).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>価格帯</span>
            <select value={band} onChange={(e) => setBand(e.target.value as PriceBand)}>
              {(Object.keys(BANDS) as PriceBand[]).map((b) => (
                <option key={b} value={b}>
                  {BANDS[b][0]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>用途</span>
            <select value={purpose} onChange={(e) => setPurpose(e.target.value)}>
              <option value="all">すべて</option>
              {purposes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label className="smap__check">
            <input type="checkbox" checked={withPrev} onChange={(e) => setWithPrev(e.target.checked)} />
            <span>前の世代も置く</span>
          </label>
        </div>
      </div>

      {dom ? (
        <svg className="smap__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${A.label}のポジショニングマップ。${pts.length}足`}>
          {ticks(dom.x0, dom.x1).map((t) => (
            <g key={`x${t}`}>
              <line x1={sx(t)} x2={sx(t)} y1={PAD.t} y2={H - PAD.b} className="smap__grid" />
              <text x={sx(t)} y={H - PAD.b + 16} textAnchor="middle" className="smap__tick">
                {A.xf(t)}
              </text>
            </g>
          ))}
          {ticks(dom.y0, dom.y1).map((t) => (
            <g key={`y${t}`}>
              <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} className="smap__grid" />
              <text x={PAD.l - 6} y={sy(t) + 4} textAnchor="end" className="smap__tick">
                {A.yf(t)}
              </text>
            </g>
          ))}
          <text x={W - PAD.r} y={H - 6} textAnchor="end" className="smap__axis">
            {A.x}
          </text>
          <text x={PAD.l} y={PAD.t - 4} className="smap__axis">
            {A.y}
          </text>
          {pts.map((p) => {
            const cx = sx(A.xv(p)!);
            const cy = sy(A.yv(p)!);
            const on = p.id === sel;
            return (
              <g key={p.id} className={`smap__pt${on ? " is-on" : ""}${p.lifecycle === "previous" ? " is-prev" : ""}`}>
                <circle cx={cx} cy={cy} r={on ? 7 : 5} />
                <circle
                  cx={cx}
                  cy={cy}
                  r={16}
                  className="smap__hit"
                  tabIndex={0}
                  role="button"
                  aria-label={p.name}
                  onClick={() => setSel(on ? null : p.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSel(on ? null : p.id);
                    }
                  }}
                />
                {on ? (
                  <text x={cx} y={cy - 12} textAnchor="middle" className="smap__name">
                    {p.name}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      ) : null}

      <div className="smap__card" aria-live="polite">
        {picked ? (
          <>
            <p className="smap__card-brand latin">{brands[picked.brand]}</p>
            <p className="smap__card-name latin">
              {picked.name}
              {picked.lifecycle === "previous" ? <span className="muted">（前の世代）</span> : null}
            </p>
            <p className="smap__card-catch">{picked.catch}</p>
            <dl className="smap__card-facts">
              <div>
                <dt>公式価格</dt>
                <dd>{picked.priceJpy ? formatYen(picked.priceJpy) : "未確認"}</dd>
              </div>
              <div>
                <dt>重量</dt>
                <dd>{picked.weight ? picked.weight.label : "未確認"}</dd>
              </div>
              <div>
                <dt>かかと／ドロップ</dt>
                <dd>
                  {picked.stackHeelMm != null ? `${picked.stackHeelMm}mm` : "未確認"}／{picked.dropMm != null ? `${picked.dropMm}mm` : "未確認"}
                </dd>
              </div>
            </dl>
            <Link href={`/shoes/${picked.series}`} className="m-link">
              くわしく見る
            </Link>
          </>
        ) : (
          <p className="muted">
            点をタップすると、そのシューズの要約が出ます。{pts.length}
            足を表示中。
          </p>
        )}
      </div>

      <div className="smap__notes">
        <p>置いているのは、メーカー公式などの出典で確認できた数値だけです。クッションや反発の強さのように、測った根拠のない点数は使っていません。</p>
        {axis === "weight-price" ? (
          <p>
            重量は、メーカーが計測したサイズの値です。計測サイズ（27cm・28cm
            など）はメーカーやモデルで違うため、数グラムの差は誤差の範囲として見てください。価格は公式の通常価格（税込）で、セール価格ではありません。
          </p>
        ) : null}
        {missing.length ? (
          <details>
            <summary>数値がそろわず、置いていないシューズ（{missing.length}足）</summary>
            <p>{missing.map((p) => p.name).join("、")}</p>
          </details>
        ) : null}
      </div>
    </div>
  );
}
