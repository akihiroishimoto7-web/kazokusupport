import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Photo } from "@/components/Photo";
import { getSeriesInfo } from "@/content/series";
import { getSeries } from "@/lib/articles";
import { formatDate } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";

const info = getSeriesInfo("run-beautifully")!;
export const metadata = buildMetadata({ title: `${info.title}｜${info.question}`, description: info.intro, path: info.path });

/** 研究連載「美しく走る。」：公開済みの記事があるときだけページを出す */
export default function RunBeautifullyPage() {
  const list = getSeries(info.id);
  if (!list.length) notFound();
  return (
    <div className="essays series-page">
      <div className="wrap">
        <Breadcrumbs
          items={[
            { name: "走ること、生きること", path: "/life" },
            { name: info.title, path: info.path },
          ]}
        />
      </div>
      <header className="essays__head wrap">
        <p className="series-page__kicker">研究連載</p>
        <h1 className="essays__title">{info.title}</h1>
        <p className="series-page__question">{info.question}</p>
        <p className="essays__intro">{info.intro}</p>
      </header>
      <ol role="list" className="essays__list wrap">
        {list.map((e, i) => (
          <li key={e.slug}>
            <Link href={`/articles/${e.slug}`} className="essay-entry">
              {e.hero ? <Photo id={e.hero} ratio="3/2" sizes="(min-width: 960px) 40vw, 100vw" caption={false} className="essay-entry__photo" /> : null}
              <span className="essay-entry__text">
                <span className="series-page__no num">第{i + 1}回</span>
                <span className="essay-entry__title">{e.title}</span>
                {e.lede ? <span className="essay-entry__lede">{e.lede}</span> : null}
                <time className="essay-entry__date" dateTime={e.publishedAt}>
                  {formatDate(e.publishedAt)}
                </time>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <section className="wrap series-page__notes" aria-labelledby="principles">
        <h2 className="series-page__h2" id="principles">
          書き方の約束
        </h2>
        <ul role="list" className="series-page__list">
          {info.principles.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <h2 className="series-page__h2">これから探りたいこと</h2>
        <p className="series-page__themes">{info.themes.join("　/　")}</p>
        <p className="series-page__small">記事になったものから、順に加えていきます。</p>
      </section>
    </div>
  );
}
