"""コース地図を、現代的なデザインで描き直す

使い方: python3 scripts/routes/render_modern.py [slug ...]
- 地理院タイル（淡色地図）を取得し、色を置き換えて落ち着いた配色にする
  （水面＝やわらかな青、主要道路＝白、建物＝薄いグレー、文字＝グレー）
- GPX のルートを太い青の線で描き、1kmごと（長いコースは2kmごと）の距離表示、
  スタート・ゴール、方位、縮尺を入れる
- 出力: public/maps/<slug>.webp と scripts/routes/out/<slug>-map.json（zoom・bbox・サイズ）
  ※ zoom と bbox は content/courses.ts の MAPS に写す（ルートと地図の重ね合わせに使う）
"""
import io, json, math, os, re, sys, time, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
UA = {"User-Agent": "RunLifeHiroshima-build/0.2 (non-commercial site build)"}
FONT_LATIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "InstrumentSans.ttf")
FONT_JA = "/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf"

# コースごとの描画条件（形・画面の向き）
COURSES = {
    "riverside-run": dict(kind="loop", size=(1200, 1600)),
    "otagawa-riverside": dict(kind="out-and-back", size=(1600, 1200)),
    "chuo-park": dict(kind="loop", size=(1600, 1200)),
    "peace-park": dict(kind="loop", size=(1600, 1200)),
    "ujina-minato-park": dict(kind="loop", size=(1600, 1200)),
    "hijiyama": dict(kind="loop", size=(1600, 1200)),
    "terayama-park": dict(kind="one-way", size=(1600, 1200)),
    "ushitayama": dict(kind="one-way", size=(1600, 1200)),
}

BLUE = (31, 94, 176)
NAVY = (22, 45, 84)
YELLOW = (255, 214, 64)


def get(url, tries=4):
    for t in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()
        except Exception:
            time.sleep(2 + 3 * t)
    raise RuntimeError(url)


def tile_xy(lat, lon, z):
    n = 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def read_gpx(slug):
    x = open(os.path.join(ROOT, "public", "gpx", f"{slug}.gpx"), encoding="utf-8").read()
    return [(float(a), float(b)) for a, b in re.findall(r'<trkpt lat="([\d.]+)" lon="([\d.]+)"', x)]


def hav(a, b):
    R = 6371008.8
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 2 * R * math.asin(min(1, math.sqrt(h)))


def recolor(img):
    """淡色地図の配色を置き換える"""
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    out = np.empty_like(a)
    out[...] = (246, 247, 249)  # 土地
    near = lambda c, tol=22: (np.abs(r - c[0]) < tol) & (np.abs(g - c[1]) < tol) & (np.abs(b - c[2]) < tol)
    water = (b > r + 30) & (b > 200) & (g > 180)
    road_major = (r > 230) & (g > 190) & (b < 200) & (r - b > 50)
    gray = (np.abs(r - g) < 8) & (np.abs(g - b) < 8)
    build = gray & (r > 185) & (r < 245)
    outline = gray & (r >= 60) & (r <= 185)
    ink = (r < 60) & (g < 60) & (b < 60)
    green_txt = near((0, 90, 60), 40)
    out[build] = (232, 235, 240)
    out[outline] = (214, 218, 226)
    out[road_major] = (255, 255, 255)
    out[water] = (186, 216, 242)
    out[ink | green_txt] = (128, 136, 150)
    return Image.fromarray(out.astype(np.uint8))


def choose_zoom(pts, W, H):
    lats = [p[0] for p in pts]; lons = [p[1] for p in pts]
    for z in range(17, 11, -1):
        x0, y1 = tile_xy(min(lats), min(lons), z)
        x1, y0 = tile_xy(max(lats), max(lons), z)
        if (x1 - x0) * 256 < W * 0.70 and (y1 - y0) * 256 < H * 0.70:
            return z, [min(lats), min(lons), max(lats), max(lons)]
    return 12, [min(lats), min(lons), max(lats), max(lons)]


def pill(d, xy, text, font, fill, fg, pad=(16, 9), anchor="left"):
    x, y = xy
    bb = d.textbbox((0, 0), text, font=font)
    w, h = bb[2] - bb[0] + pad[0] * 2, bb[3] - bb[1] + pad[1] * 2
    if anchor == "left":
        box = (x, y - h / 2, x + w, y + h / 2)
    else:
        box = (x - w, y - h / 2, x, y + h / 2)
    d.rounded_rectangle(box, radius=h / 2, fill=fill)
    d.text((box[0] + pad[0] - bb[0], box[1] + pad[1] - bb[1]), text, font=font, fill=fg)
    return box


def render(slug):
    cfg = COURSES[slug]
    W, H = cfg["size"]
    pts = read_gpx(slug)
    z, bbox = choose_zoom(pts, W, H)
    x0, y1 = tile_xy(bbox[0], bbox[1], z)
    x1, y0 = tile_xy(bbox[2], bbox[3], z)
    left = (x0 + x1) / 2 * 256 - W / 2
    top = (y0 + y1) / 2 * 256 - H / 2

    base = Image.new("RGB", (W, H), (246, 247, 249))
    for tx in range(int(left // 256), int((left + W) // 256) + 1):
        for ty in range(int(top // 256), int((top + H) // 256) + 1):
            t = Image.open(io.BytesIO(get(f"https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{tx}/{ty}.png")))
            base.paste(recolor(t), (int(tx * 256 - left), int(ty * 256 - top)))
            time.sleep(0.04)

    S = 2  # 高精細に描いてから縮小
    img = base.resize((W * S, H * S), Image.LANCZOS).convert("RGBA")
    xy = []
    for la, lo in pts:
        tx, ty = tile_xy(la, lo, z)
        xy.append(((tx * 256 - left) * S, (ty * 256 - top) * S))

    # ルートのやわらかな影 → 白い縁 → 青い線
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).line(xy, fill=(20, 40, 80, 90), width=34, joint="curve")
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(img)
    d.line(xy, fill=(255, 255, 255, 255), width=30, joint="curve")
    d.line(xy, fill=BLUE + (255,), width=18, joint="curve")
    for p in (xy[0], xy[-1]):
        d.ellipse((p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9), fill=BLUE)

    # 距離表示
    total = sum(hav(pts[i - 1], pts[i]) for i in range(1, len(pts))) / 1000
    step = 1 if total <= 6 else 2
    fnum = ImageFont.truetype(FONT_LATIN, 30 * S // 2 * 2)
    fja = ImageFont.truetype(FONT_JA, 26 * S // 2 * 2)
    acc, nxt = 0.0, step
    cx, cy = W * S / 2, H * S / 2
    for i in range(1, len(pts)):
        acc += hav(pts[i - 1], pts[i]) / 1000
        limit = total / 2 + 0.05 if cfg["kind"] == "out-and-back" else total - step * 0.4  # 往復は行きだけ表示
        if acc >= nxt and nxt < limit:
            px, py = xy[i]
            d.ellipse((px - 12, py - 12, px + 12, py + 12), fill=(255, 255, 255), outline=NAVY, width=5)
            right = px < cx  # 地図の外側へ向けてラベルを出す
            lx = px - 22 if right else px + 22
            pill(d, (lx, py), f"{nxt:g}km", fnum, YELLOW, NAVY, anchor="right" if right else "left")
            nxt += step

    # スタート・ゴール
    sx, sy = xy[0]
    label = "スタート・ゴール" if cfg["kind"] in ("loop", "out-and-back") else "スタート"
    pill(d, (sx + 26, sy), label, fja, NAVY, (255, 255, 255), anchor="left")
    d.ellipse((sx - 16, sy - 16, sx + 16, sy + 16), fill=(255, 255, 255), outline=NAVY, width=8)
    if cfg["kind"] == "one-way":
        ex, ey = xy[-1]
        d.ellipse((ex - 16, ey - 16, ex + 16, ey + 16), fill=NAVY, outline=(255, 255, 255), width=6)
        pill(d, (ex + 26, ey), f"ゴール  {total:.1f}km", fja, NAVY, (255, 255, 255), anchor="left")

    # 方位と縮尺（左下）
    m_per_px = 156543.03392 * math.cos(math.radians((bbox[0] + bbox[2]) / 2)) / 2 ** z
    for L in (50, 100, 200, 250, 500, 1000, 2000):
        if L / m_per_px > W * 0.12:
            break
    bx, by = 56 * S, H * S - 56 * S
    blen = L / m_per_px * S
    d.rounded_rectangle((bx - 24, by - 110, bx + blen + 40, by + 34), radius=18, fill=(255, 255, 255, 230))
    d.line((bx, by, bx + blen, by), fill=NAVY, width=6)
    d.line((bx, by - 12, bx, by + 6), fill=NAVY, width=6)
    d.line((bx + blen, by - 12, bx + blen, by + 6), fill=NAVY, width=6)
    fs = ImageFont.truetype(FONT_LATIN, 24 * S // 2 * 2)
    d.text((bx + blen + 10, by - 34), f"{L // 1000}km" if L >= 1000 else f"{L}m", font=fs, fill=NAVY)
    nx, ny = bx + 12, by - 62
    d.polygon([(nx, ny - 30), (nx - 16, ny + 16), (nx, ny + 6), (nx + 16, ny + 16)], fill=NAVY)
    d.text((nx + 26, ny - 22), "N", font=fs, fill=NAVY)

    out = img.convert("RGB").resize((W, H), Image.LANCZOS)
    out.save(os.path.join(ROOT, "public", "maps", f"{slug}.webp"), "WEBP", quality=88, method=6)
    os.makedirs(OUT, exist_ok=True)
    meta = dict(slug=slug, zoom=z, bbox=[round(v, 6) for v in bbox], width=W, height=H, km=round(total, 2))
    json.dump(meta, open(os.path.join(OUT, f"{slug}-map.json"), "w"))
    print(json.dumps(meta))


# ---------------------------------------------------------------- 簡潔な地図（運営者が通った道）
# 道路・建物・文字を描かず、水面とルートと、いくつかの目印だけで構成する。
# 色は Atelier（生成り・灰・墨）。投影（zoom・bbox）は詳しい地図と同じなので、ルートの重ね合わせはそのまま使える
SIMPLE = {
    "motoyasu-ujina": dict(kind="one-way", size=(1200, 1600), labels=[
        (34.39547, 132.45352, "原爆ドーム", "r"), (34.3800, 132.4497, "元安川", "l"),
        (34.3530, 132.4555, "広島港", "l"), (34.34046, 132.46273, "宇品灯台", "r")]),
    "miyuki-gion": dict(kind="one-way", size=(1200, 1600), labels=[
        (34.37493, 132.46018, "御幸橋", "r"), (34.39547, 132.45352, "原爆ドーム", "l"),
        (34.40215, 132.45954, "広島城", "r"), (34.4170, 132.4595, "太田川", "l"), (34.42439, 132.46455, "大芝水門", "r")]),
    "kawa-meguri": dict(kind="loop", size=(1200, 1600), labels=[
        (34.40215, 132.45954, "広島城", "c"), (34.40034, 132.46745, "縮景園", "l"),
        (34.3880, 132.4712, "京橋川", "r"), (34.3800, 132.4497, "元安川", "l"), (34.39547, 132.45352, "原爆ドーム", "l")]),
}
LAND = (243, 240, 232)
WATER = (214, 221, 223)
INK = (23, 22, 20)
MUTE = (105, 101, 94)


def water_mask(img):
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return Image.fromarray((((b > r + 30) & (b > 200) & (g > 180)) * 255).astype(np.uint8))


def simplify(pts, tol):
    """線を間引く（Douglas-Peucker）。描画用で、GPX は変えない"""
    if len(pts) < 3:
        return pts
    (ax, ay), (bx, by) = pts[0], pts[-1]
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy) or 1e-9
    far, idx = -1, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        dist = abs(dy * px - dx * py + bx * ay - by * ax) / L if (dx or dy) else math.hypot(px - ax, py - ay)
        if dist > far:
            far, idx = dist, i
    if far <= tol:
        return [pts[0], pts[-1]]
    return simplify(pts[: idx + 1], tol)[:-1] + simplify(pts[idx:], tol)


def smooth(pts, n=3):
    """角をまるめる（Chaikin）。始点と終点は動かさない"""
    for _ in range(n):
        out = [pts[0]]
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            out += [(0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by), (0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by)]
        out.append(pts[-1])
        pts = out
    return pts


def drop_specks(mask, min_area):
    """小さな水面（池・堀・水路の切れ端）を消す。川と海だけを残す"""
    from collections import deque
    a = np.asarray(mask) > 127
    h, w = a.shape
    seen = np.zeros_like(a)
    keep = np.zeros_like(a)
    for y0 in range(h):
        row = a[y0] & ~seen[y0]
        for x0 in np.nonzero(row)[0]:
            if seen[y0, x0]:
                continue
            comp, q = [], deque([(y0, x0)])
            seen[y0, x0] = True
            while q:
                y, x = q.popleft()
                comp.append((y, x))
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < h and 0 <= nx < w and a[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        q.append((ny, nx))
            touches_edge = any(y in (0, h - 1) or x in (0, w - 1) for y, x in comp)
            if len(comp) >= min_area or (touches_edge and len(comp) >= min_area // 4):
                ys, xs = zip(*comp)
                keep[list(ys), list(xs)] = True
    return Image.fromarray((keep * 255).astype(np.uint8))


def render_simple(slug):
    cfg = SIMPLE[slug]
    pts = read_gpx(slug)
    z = cfg.get("zoom", 14)
    lats = [p[0] for p in pts]; lons = [p[1] for p in pts]
    bbox = [min(lats), min(lons), max(lats), max(lons)]
    x0, y1 = tile_xy(bbox[0], bbox[1], z)
    x1, y0 = tile_xy(bbox[2], bbox[3], z)
    ew, eh = (x1 - x0) * 256, (y1 - y0) * 256
    # ルートが画面の主役になるよう、余白を控えめに。縦長の 3:4 を基本に
    H = int(max(eh * 1.28, ew * 1.6, 640))
    W = int(max(ew * 1.9, H * 0.75))
    left = (x0 + x1) / 2 * 256 - W / 2
    top = (y0 + y1) / 2 * 256 - H / 2

    mask = Image.new("L", (W, H), 0)
    for tx in range(int(left // 256), int((left + W) // 256) + 1):
        for ty in range(int(top // 256), int((top + H) // 256) + 1):
            t = Image.open(io.BytesIO(get(f"https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{tx}/{ty}.png")))
            mask.paste(water_mask(t), (int(tx * 256 - left), int(ty * 256 - top)))
            time.sleep(0.04)
    S = 3
    # 小さな池や水路の点を消し（開く）、文字や橋で欠けた水面を埋めて（閉じる）、岸の線をなめらかに
    # 橋で途切れた川をつなぐ（閉じる）→ 小さな池や堀だけを消す
    m = mask.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    m = drop_specks(m, min_area=cfg.get("min_water", 400))
    m = m.resize((W * S, H * S), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.6 * S))
    m = m.point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.GaussianBlur(0.8 * S))
    img = Image.new("RGBA", (W * S, H * S), LAND + (255,))
    img.paste(Image.new("RGBA", img.size, WATER + (255,)), (0, 0), m)

    xy = []
    for la, lo in pts:
        tx, ty = tile_xy(la, lo, z)
        xy.append(((tx * 256 - left) * S, (ty * 256 - top) * S))
    def P(la, lo):
        tx, ty = tile_xy(la, lo, z)
        return (tx * 256 - left) * S, (ty * 256 - top) * S

    line = smooth(simplify(xy, 2.2 * S))
    d = ImageDraw.Draw(img)
    d.line(line, fill=LAND + (255,), width=int(9 * S), joint="curve")
    d.line(line, fill=INK + (255,), width=int(3.6 * S), joint="curve")

    fja = ImageFont.truetype(FONT_JA, int(13 * S))
    fsm = ImageFont.truetype(FONT_LATIN, int(10 * S))
    for la, lo, text, side in cfg["labels"]:
        px, py = P(la, lo)
        bb = d.textbbox((0, 0), text, font=fja)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        gap = 12 * S
        if side == "c":
            tx, ty = px - tw / 2, py + gap
        else:
            tx, ty = (px + gap if side == "r" else px - gap - tw), py - th / 2
        d.text((tx, ty - bb[1]), text, font=fja, fill=MUTE)

    total = sum(hav(pts[i - 1], pts[i]) for i in range(1, len(pts))) / 1000
    r = 6.5 * S
    sx, sy = xy[0]
    d.ellipse((sx - r, sy - r, sx + r, sy + r), fill=LAND, outline=INK, width=int(2.6 * S))
    if cfg["kind"] == "one-way":
        ex, ey = xy[-1]
        d.ellipse((ex - r, ey - r, ex + r, ey + r), fill=INK)

    # 方位と縮尺（左下に、細く）
    m_per_px = 156543.03392 * math.cos(math.radians((bbox[0] + bbox[2]) / 2)) / 2 ** z
    for L in (100, 200, 250, 500, 1000, 2000):
        if L / m_per_px > W * 0.12:
            break
    bx, by = 24 * S, H * S - 24 * S
    blen = L / m_per_px * S
    lw = max(2, int(1.2 * S))
    d.line((bx, by, bx + blen, by), fill=INK, width=lw)
    d.text((bx + blen + 6 * S, by - 9 * S), f"{L // 1000}km" if L >= 1000 else f"{L}m", font=fsm, fill=INK)
    nx, ny = bx + 3 * S, by - 26 * S
    d.line((nx, ny + 9 * S, nx, ny - 6 * S), fill=INK, width=lw)
    d.polygon([(nx, ny - 11 * S), (nx - 3.5 * S, ny - 4 * S), (nx + 3.5 * S, ny - 4 * S)], fill=INK)
    d.text((nx + 7 * S, ny - 10 * S), "N", font=fsm, fill=INK)

    out = img.convert("RGB").resize((int(W * 2), int(H * 2)), Image.LANCZOS)  # 画面の2倍の解像度で保存（重ね合わせは W・H で計算）
    out.save(os.path.join(ROOT, "public", "maps", f"{slug}.webp"), "WEBP", quality=88, method=6)
    os.makedirs(OUT, exist_ok=True)
    meta = dict(slug=slug, zoom=z, bbox=[round(v, 6) for v in bbox], width=W, height=H, km=round(total, 2))
    json.dump(meta, open(os.path.join(OUT, f"{slug}-map.json"), "w"))
    print(json.dumps(meta))


if __name__ == "__main__":
    for s in sys.argv[1:] or [*COURSES, *SIMPLE]:
        render_simple(s) if s in SIMPLE else render(s)
