import Link from "next/link";
import { pillars, subNav, toolsNav } from "@/lib/nav";
import { channels, site } from "@/content/site";
import { amebloUrl, instagramUrl, social } from "@/content/social";
import { affiliateActive } from "@/lib/shop";

export function SiteFooter() {
  // Instagram・アメブロの設定（content/social.ts）があれば、それを優先して表示
  const live = channels
    .map((c) => (c.id === "ameblo" ? { ...c, url: c.url ?? amebloUrl() } : c.id === "instagram" ? { ...c, url: c.url ?? instagramUrl(), name: social.instagram.username ? `Instagram @${social.instagram.username}` : c.name } : c))
    .filter((c) => c.url);
  return (
    <footer className="site-footer">
      <div className="wrap site-footer__inner">
        <div className="site-footer__brand">
          <p className="site-footer__message serif">{site.message}</p>
          <p className="site-footer__about">
            広島在住の市民ランナーが運営する、個人のランニングメディアです。
            {affiliateActive ? "一部のリンクはアフィリエイト広告を利用しています。" : null}
          </p>
        </div>
        <nav className="site-footer__nav site-footer__pillars" aria-label="フッター" data-placement="footer">
          {pillars.map((p) => (
            <div key={p.id} className="site-footer__pillar">
              <p className="site-footer__en latin">{p.en}</p>
              <ul role="list">
                {p.items.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href}>{n.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="site-footer__pillar">
            <p className="site-footer__en latin">TOOLS</p>
            <ul role="list">
              {toolsNav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href}>{n.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <ul role="list" className="site-footer__sub">
            {subNav.map((n) => (
              <li key={n.href}>
                <Link href={n.href}>{n.label}</Link>
              </li>
            ))}
            {live.map((c) => (
              <li key={c.id}>
                <a href={c.url!} target="_blank" rel="noopener noreferrer">
                  {c.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="site-footer__giant latin" aria-hidden="true">
        RUN LIFE HIROSHIMA
      </p>
      <div className="wrap site-footer__base">
        <p className="num">© 2026 {site.name}</p>
        <p>速さより、続けること。</p>
      </div>
    </footer>
  );
}
