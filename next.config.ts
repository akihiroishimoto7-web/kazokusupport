import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // GA4（content/analytics.ts）の計測ビーコン用に Google のドメインだけを許可
      "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com https://cyberjapandata.gsi.go.jp",
      "font-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      // Next.js のインラインスクリプトのため 'unsafe-inline' を許可。外部スクリプトは GA4（gtag.js）だけ
      `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // このプロジェクト単体をルートとして扱う（親ディレクトリの別プロジェクトと混ざらないように）
  outputFileTracingRoot: here,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [390, 640, 828, 1080, 1280, 1600, 1920],
    imageSizes: [96, 160, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Instagram 公式APIの画像と、アメブロの画像サーバー（RSS本文の画像）だけを許可
    remotePatterns: [
      { protocol: "https", hostname: "*.cdninstagram.com" },
      { protocol: "https", hostname: "*.fbcdn.net" },
      { protocol: "https", hostname: "stat.ameba.jp" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // 掲載をやめたページは、行き止まりにせずコース図鑑へ（2026-12-21 運営者の判断で瀬野川を削除）
  async redirects() {
    return [{ source: "/courses/senogawa", destination: "/courses", permanent: true }];
  },
};

export default nextConfig;
