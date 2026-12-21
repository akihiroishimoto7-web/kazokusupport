import "server-only";
import fs from "node:fs";
import path from "node:path";
import { haversine, parseGpx, summarizeGpx, type GpxSummary } from "./gpx";
import type { Course } from "./types";

/** コースのGPXから距離・累積標高・高低図を計算（ビルド時） */
export function courseStats(c: Course): GpxSummary | null {
  if (!c.route) return null;
  const file = path.join(process.cwd(), "public", "gpx", path.basename(c.route.gpx));
  if (!fs.existsSync(file)) return null;
  return summarizeGpx(parseGpx(fs.readFileSync(file, "utf8")));
}

/** ゆっくり走ったときの所要時間（1kmあたり7〜8分で計算） */
export function jogMinutes(km: number): [number, number] {
  const lo = Math.max(5, Math.floor((km * 7) / 5) * 5);
  const hi = Math.max(lo + 5, Math.ceil((km * 8) / 5) * 5);
  return [lo, hi];
}

export const ROUTE_KIND_LABEL = { loop: "周回", "out-and-back": "往復", "one-way": "片道" } as const;

/** 山道など上りの多いルートの歩行時間の目安（ネイスミスの法則：時速5km＋上り600mごとに1時間） */
export function hikeMinutes(km: number, gainM: number): [number, number] {
  const base = (km / 5) * 60 + (gainM / 600) * 60;
  return [Math.max(5, Math.floor(base / 5) * 5), Math.ceil((base * 1.25) / 5) * 5];
}

export type RoutePoint = { x: number; y: number; km: number; ele: number | null };

/** 地図画像（Webメルカトル・地理院タイル）上の位置（%）に、GPXの各点を変換します */
export function routeOnMap(c: Course): RoutePoint[] | null {
  if (!c.route) return null;
  const file = path.join(process.cwd(), "public", "gpx", path.basename(c.route.gpx));
  if (!fs.existsSync(file)) return null;
  const pts = parseGpx(fs.readFileSync(file, "utf8"));
  const { zoom, bbox, width: W, height: H } = c.route.map;
  const tile = (lat: number, lon: number) => {
    const n = 2 ** zoom;
    const x = ((lon + 180) / 360) * n;
    const y = ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n;
    return [x * 256, y * 256] as const;
  };
  const [x0, y1] = tile(bbox[0], bbox[1]);
  const [x1, y0] = tile(bbox[2], bbox[3]);
  const left = (x0 + x1) / 2 - W / 2;
  const top = (y0 + y1) / 2 - H / 2;
  let km = 0;
  return pts.map((p, i) => {
    if (i) km += haversine(pts[i - 1]!, p) / 1000;
    const [x, y] = tile(p.lat, p.lon);
    return { x: +(((x - left) / W) * 100).toFixed(2), y: +(((y - top) / H) * 100).toFixed(2), km: +km.toFixed(3), ele: p.ele };
  });
}

/** 絞り込み・提案に使う、コースの要約（クライアントへ渡せる形） */
export function courseSummary(c: Course): import("./course-moods").CourseSummary {
  const s = courseStats(c);
  return {
    slug: c.slug,
    name: c.name,
    catch: c.catch,
    area: c.area,
    wards: c.area.split("・").map((w) => w.trim()),
    status: c.status,
    kind: c.route?.kind ?? (c.itinerary ? "one-way" : null),
    km: s ? +s.distanceKm.toFixed(1) : null,
    gainM: s?.elevationGainM ?? null,
    tags: c.tags,
  };
}

export type CourseMapItem = {
  slug: string;
  name: string;
  headline: string;
  km: number | null;
  gainM: number | null;
  kind: "loop" | "out-and-back" | "one-way" | null;
  status: Course["status"];
  /** ルートの線（間引いたもの。[緯度, 経度]） */
  line: [number, number][];
  /** 線がないコースの位置 */
  at: [number, number] | null;
  atLabel: string | null;
  visual: { src: string; kind: "photo" | "map" } | null;
};

/** 全コースの地図に使うデータ。線は120点ほどに間引く（地図の上で見分けられれば十分） */
export function courseMapItem(c: Course, photoSrc?: string): CourseMapItem {
  const s = courseStats(c);
  let line: [number, number][] = [];
  if (c.route) {
    const file = path.join(process.cwd(), "public", "gpx", path.basename(c.route.gpx));
    if (fs.existsSync(file)) {
      const pts = parseGpx(fs.readFileSync(file, "utf8"));
      const step = Math.max(1, Math.ceil(pts.length / 120));
      line = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p) => [+p.lat.toFixed(5), +p.lon.toFixed(5)]);
    }
  }
  return {
    slug: c.slug,
    name: c.name,
    headline: c.story?.headline ?? c.catch,
    km: s ? +s.distanceKm.toFixed(1) : null,
    gainM: s?.elevationGainM ?? null,
    kind: c.route?.kind ?? (c.itinerary ? "one-way" : null),
    status: c.status,
    line,
    at: line.length ? null : c.location?.at ?? null,
    atLabel: line.length ? null : c.location?.label ?? null,
    visual: photoSrc ? { src: photoSrc, kind: "photo" } : c.route ? { src: c.route.map.src, kind: "map" } : null,
  };
}
