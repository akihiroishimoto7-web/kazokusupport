"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CourseMapItem } from "@/lib/course-stats";
import { formatMinutes, minutesFor } from "@/lib/course-plan";

const KIND = { loop: "周回", "out-and-back": "往復", "one-way": "片道" } as const;
const TRUST = { surveyed: "実走済み", routed: "想定ルート", guide: "調査中", outline: "調査中", draft: "" } as const;

/**
 * 広島のコースを一望する地図。地理院タイル（淡色地図）を、落ち着いた色に調整して使う（無料・出典を表示）。
 * ルートをタップすると、下に概要を出す。現在地は、ボタンを押したときだけ取得し、どこにも保存・送信しない。
 */
export default function CourseMap({ items }: { items: CourseMapItem[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const me = useRef<L.CircleMarker | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [geo, setGeo] = useState<"idle" | "busy" | "shown" | "denied" | "far" | "unavailable">("idle");

  // 地図をつくる（1回だけ）
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true, scrollWheelZoom: false, attributionControl: true, minZoom: 10, maxZoom: 18 });
    L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", {
      attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">地理院タイル</a>',
      maxZoom: 18,
    }).addTo(m);
    m.attributionControl.setPrefix(false);
    layer.current = L.layerGroup().addTo(m);
    m.setView([34.395, 132.46], 12);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  // ルートと印を描く（絞り込みが変わるたびに）
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const bounds = L.latLngBounds([]);
    // 最初の眺めは、市の中心から10km以内のコースに合わせる（可部などの遠いコースは、縮小すると見える）
    const near = (p: [number, number]) => L.latLng(p).distanceTo([34.395, 132.46]) < 10_000;
    for (const it of items) {
      const on = it.slug === selected;
      if (it.line.length) {
        // タップしやすいよう、見えない太い線を下に敷く
        const hit = L.polyline(it.line, { color: "#000", opacity: 0, weight: 22 });
        const line = L.polyline(it.line, {
          color: on ? "#121211" : "#2b2a27",
          weight: on ? 6 : 3.5,
          opacity: on ? 1 : it.status === "surveyed" ? 0.9 : 0.6,
          dashArray: it.status === "surveyed" ? undefined : "6 7",
          lineCap: "round",
        });
        for (const l of [hit, line]) l.on("click", () => setSelected(it.slug)).addTo(g);
        L.circleMarker(it.line[0]!, { radius: on ? 6 : 4, color: "#121211", weight: 2, fillColor: "#f4f0e7", fillOpacity: 1 })
          .on("click", () => setSelected(it.slug))
          .addTo(g);
        it.line.forEach((p) => near(p) && bounds.extend(p));
      } else if (it.at) {
        L.circleMarker(it.at, { radius: on ? 9 : 7, color: "#121211", weight: 2, fillColor: "#d9d4c9", fillOpacity: 1, dashArray: "2 3" })
          .on("click", () => setSelected(it.slug))
          .addTo(g);
        if (near(it.at)) bounds.extend(it.at);
      }
    }
    if (!selected) {
      if (bounds.isValid()) m.fitBounds(bounds, { padding: [24, 24], maxZoom: 15 });
      else {
        // 中心から遠いコースだけが残ったときは、それに合わせる
        const all = L.latLngBounds(items.flatMap((x) => (x.line.length ? x.line : x.at ? [x.at] : [])));
        if (all.isValid()) m.fitBounds(all, { padding: [24, 24], maxZoom: 15 });
      }
    }
  }, [items, selected]);

  // 選んだコースへ寄る
  useEffect(() => {
    const m = map.current;
    const it = items.find((x) => x.slug === selected);
    if (!m || !it) return;
    if (it.line.length) m.fitBounds(L.latLngBounds(it.line), { padding: [32, 32], maxZoom: 15 });
    else if (it.at) m.setView(it.at, 15);
  }, [selected, items]);

  const locate = () => {
    if (!("geolocation" in navigator)) return setGeo("unavailable");
    setGeo("busy");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const m = map.current;
        if (!m) return;
        const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        me.current?.remove();
        me.current = L.circleMarker(p, { radius: 7, color: "#fff", weight: 3, fillColor: "#3a6ea5", fillOpacity: 1 }).addTo(m);
        // 広島市の周辺（おおよそ40km）にいるときだけ、地図を現在地へ寄せる
        const far = m.distance(p, [34.395, 132.46]) > 40_000;
        if (!far) m.setView(p, 13);
        setGeo(far ? "far" : "shown");
      },
      () => setGeo("denied"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  const it = items.find((x) => x.slug === selected);
  return (
    <div className="cm">
      <div className="cm__map" ref={el} role="region" aria-label="広島のランニングコースの地図" />
      <div className="cm__bar">
        <p className="cm__legend">
          <span className="cm__key cm__key--solid" aria-hidden="true" />
          実走済み
          <span className="cm__key cm__key--dash" aria-hidden="true" />
          想定ルート
          <span className="cm__key cm__key--dot" aria-hidden="true" />
          調査中
        </p>
        <button type="button" className="cm__locate" onClick={locate} disabled={geo === "busy"}>
          {geo === "busy" ? "現在地を確かめています…" : "現在地を表示"}
        </button>
      </div>
      <p className="cm__geo" aria-live="polite">
        {geo === "denied"
          ? "現在地を取得できませんでした（位置情報の許可が必要です）。"
          : geo === "far"
            ? "現在地は、広島市の周辺から離れているようです。"
            : geo === "unavailable"
              ? "この端末では、現在地を取得できません。"
              : geo === "shown"
                ? "青い点が現在地です。位置はこの画面の中だけで使い、保存も送信もしません。"
                : "現在地は、ボタンを押したときだけ使います。"}
      </p>
      {it ? (
        <div className="cm__card" aria-live="polite">
          {it.visual ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={it.visual.src} alt="" className={`cm__visual cm__visual--${it.visual.kind}`} loading="lazy" />
          ) : null}
          <div className="cm__body">
            <p className="cm__meta">{TRUST[it.status]}</p>
            <p className="cm__name">{it.name}</p>
            <p className="cm__headline">{it.headline}</p>
            {it.km != null ? (
              <p className="cm__nums num">
                {it.km.toFixed(1)}km{it.kind ? `・${KIND[it.kind]}` : ""}
                {it.gainM != null ? `・上り${it.gainM}m` : ""}
                <span>
                  ゆっくり走って約{formatMinutes(minutesFor(it.km, 7, it.gainM ?? 0))}〜{formatMinutes(minutesFor(it.km, 8, it.gainM ?? 0))}
                </span>
              </p>
            ) : (
              <p className="cm__nums">{it.atLabel ? `印の位置：${it.atLabel}` : "ルートは調査中"}</p>
            )}
            <Link href={`/courses/${it.slug}`} className="at-link">
              このコースを見る
            </Link>
          </div>
          <button type="button" className="cm__close" onClick={() => setSelected(null)} aria-label="閉じる">
            ×
          </button>
        </div>
      ) : (
        <p className="cm__hint">線や印をタップすると、コースの概要が出ます。</p>
      )}
    </div>
  );
}
