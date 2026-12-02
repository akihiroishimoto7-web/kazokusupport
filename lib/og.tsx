import { ImageResponse } from "next/og";

/**
 * 共有用の画像（OG 画像）。比較ページなどを共有したときに出る一枚。
 * 外部フォントに頼らない（ビルドが外部に依存しないように）ため、欧文（モデル名）だけで組む。
 * 色と余白はデザインシステム「Atelier」（docs/design/system.md）に合わせる。
 */
export const OG_SIZE = { width: 1200, height: 630 };

export function pairImage({ a, b }: { a: string; b: string; kicker?: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          background: "#efebe2",
          color: "#171614",
        }}
      >
        <div style={{ display: "flex", width: 56, height: 2, background: "#7c2d2b" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", fontSize: 76, letterSpacing: -2, lineHeight: 1.05 }}>{a}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ display: "flex", width: 72, height: 2, background: "#171614" }} />
            <div style={{ display: "flex", fontSize: 26, color: "#69655e", letterSpacing: 4 }}>VS</div>
          </div>
          <div style={{ display: "flex", fontSize: 76, letterSpacing: -2, lineHeight: 1.05 }}>{b}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 3 }}>
          <div style={{ display: "flex" }}>RUN LIFE HIROSHIMA</div>
          <div style={{ display: "flex", color: "#69655e" }}>The beauty of ordinary days.</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
