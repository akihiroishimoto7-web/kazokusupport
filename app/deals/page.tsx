import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { sales } from "@/content/sales";
import { activeSales } from "@/lib/sales";
import { getShoe } from "@/content/shoes";
import { formatDate, formatYen } from "@/lib/format";
import { saleDiscount } from "@/lib/sales";
import { affiliateActive } from "@/lib/shop";
import { buildMetadata } from "@/lib/seo";
import { getAmebloEntries } from "@/lib/ameblo";
import { linkEntries, recentDeals } from "@/lib/ameblo-match";
import { AmebloRelated } from "@/components/SocialSections";
import { amebloUrl, social } from "@/content/social";

export const metadata = buildMetadata({
  title: "セール情報",
  description: "ランニングシューズや道具のセール情報。運営者が実際に確認したものだけを、確認日とともに掲載します。割引率や価格を推測で書くことはしません。",
  path: "/deals",
});

export const revalidate = 3600;

export default async function DealsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const blogDeals = recentDeals(linkEntries(await getAmebloEntries(60)), today, 6, 30);
  const active = activeSales(sales, (slug) => getShoe(slug)?.brand ?? "", today);
  return (
    <div className="page">
      <div className="wrap">
        <Breadcrumbs items={[{ name: "セール情報", path: "/deals" }]} />
      </div>
      <header className="page-head wrap">
        <p className="eyebrow">セール</p>
        <h1 className="page-title">
          <span className="wb">安いから、</span>
          <span className="wb">ではなく。</span>
        </h1>
        <p className="lede">
          ほしいと思っていた一足が、たまたま安くなっている。そういう出会いのための場所です。運営者が確認したセールだけを、確認した日とともに載せます。割引率や価格を推測で書くことはしません。
        </p>
      </header>
      <section className="wrap page-section">
        {active.length ? (
          <ul role="list" className="reads">
            {active.map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel={affiliateActive ? "sponsored noopener noreferrer" : "noopener noreferrer"} className="read">
                  <span className="read__cat">
                    {s.shop}・{formatDate(s.endsAt)}まで
                  </span>
                  <span className="read__title">{s.title}</span>
                  {s.note ? <span className="read__desc">{s.note}</span> : null}
                  <span className="read__date">{formatDate(s.checkedAt)}確認</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {active.some((s) => s.items?.length) ? (
          <div className="page-section">
            <h2 className="hub__h2" id="items">
              確認した商品
            </h2>
            <ul role="list" className="deal-items">
              {active.flatMap((s) =>
                (s.items ?? []).map((i) => (
                  <li key={`${s.id}-${i.model}-${i.color}`} className="deal-item">
                    <p className="deal-item__name latin">{i.model}</p>
                    <p className="deal-item__price">
                      {formatYen(i.priceJpy)}
                      <span className="price-log__sale">{saleDiscount(i)}%引き</span>
                      <span className="muted">（希望小売価格 {formatYen(i.msrpJpy)}）</span>
                    </p>
                    <dl className="deal-item__facts">
                      <div>
                        <dt>色</dt>
                        <dd>{i.color}</dd>
                      </div>
                      <div>
                        <dt>サイズ・幅</dt>
                        <dd>
                          {i.gender}・{i.sizes}・{i.width}
                        </dd>
                      </div>
                      <div>
                        <dt>送料</dt>
                        <dd>{i.shippingJpy == null ? "未確認" : i.shippingJpy === 0 ? "無料" : formatYen(i.shippingJpy)}</dd>
                      </div>
                      {i.pointsNote ? (
                        <div>
                          <dt>ポイント</dt>
                          <dd>{i.pointsNote}（価格には含めていません）</dd>
                        </div>
                      ) : null}
                      <div>
                        <dt>販売店</dt>
                        <dd>
                          <a href={i.url} target="_blank" rel={affiliateActive ? "sponsored noopener noreferrer" : "noopener noreferrer"}>
                            {i.shop}
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt>確認</dt>
                        <dd>
                          {i.checkedAt.replace("T", " ").slice(0, 16)}
                          {i.endsAt ? `・${formatDate(i.endsAt)}まで` : null}
                        </dd>
                      </div>
                    </dl>
                  </li>
                )),
              )}
            </ul>
            <p className="muted small">
              在庫と価格は確認した時点のものです。在庫がなくなったもの、終わったもの、確認から日がたったものは自動で表示を止めます。New Balance
              のメンズは、標準幅（D）だけを載せています。
            </p>
          </div>
        ) : null}
        {active.length ? null : (
          <div className="empty-state">
            <p className="empty-state__title">いま、お知らせできるセールはありません。</p>
            <p>セールは急いで買う理由にはなりません。まずは自分に合うシューズのタイプを知っておくと、よい出会いを見逃しにくくなります。</p>
            <p>
              <Link href="/tools/shoe-finder" className="more__link">
                シューズ診断へ
              </Link>
            </p>
          </div>
        )}
        {blogDeals.length ? (
          <div className="page-section">
            <AmebloRelated
              entries={blogDeals}
              blogUrl={amebloUrl()}
              blogTitle={social.ameblo.title}
              heading="値下がりの記録（研究所ブログ）"
              note={`運営者がアメブロ「${social.ameblo.title}」に書いた、この30日の値下がりの記録です。価格は記事を書いた日のもので、いまは変わっていることがあります。広告（Ameba Pick）を含みます。`}
              placement="deals"
              headingId="blog-deals"
            />
          </div>
        ) : null}
        {affiliateActive ? <p className="muted small">このページには広告（アフィリエイトリンク）が含まれます。</p> : null}
      </section>
    </div>
  );
}
