"""GPX の最初と最後を切り落とす（自宅や生活圏を公開しないため）

使い方: python3 scripts/routes/trim-gpx.py 元.gpx 出力.gpx --start 400 --end 400
  --start / --end … 切り落とす長さ（m）
"""
import argparse, math, re

def hav(a, b):
    R = 6371008.8
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 2 * R * math.asin(min(1, math.sqrt(h)))

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("dst")
ap.add_argument("--start", type=float, default=0); ap.add_argument("--end", type=float, default=0)
a = ap.parse_args()
xml = open(a.src, encoding="utf-8").read()
pts = list(re.finditer(r"<trkpt\b[^>]*>.*?</trkpt>", xml, re.S))
ll = [tuple(map(float, re.search(r'lat="([-\d.]+)"\s+lon="([-\d.]+)"', m.group(0)).groups())) for m in pts]
cum = [0.0]
for i in range(1, len(ll)):
    cum.append(cum[-1] + hav(ll[i - 1], ll[i]))
total = cum[-1]
keep = [i for i, d in enumerate(cum) if d >= a.start and d <= total - a.end]
if len(keep) < 2:
    raise SystemExit("切り落としすぎです（残りが2点未満）")
body = "\n".join(pts[i].group(0) for i in keep)
out = xml[: pts[0].start()] + body + xml[pts[-1].end():]
open(a.dst, "w", encoding="utf-8").write(out)
print(f"{len(ll)}点 → {len(keep)}点（{total/1000:.2f}km → {(cum[keep[-1]]-cum[keep[0]])/1000:.2f}km）")
