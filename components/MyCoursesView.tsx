"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { LISTS, MY_COURSES_KEY, normalize, useMyCourses } from "@/lib/my-courses";

type Item = { slug: string; name: string; area: string; km: number | null };

/** 自分だけのコース図鑑の一覧。書き出し（JSONファイル）と読み込みができる */
export function MyCoursesView({ courses }: { courses: Item[] }) {
  const { data, ready, toggle, replace } = useMyCourses();
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const bySlug = new Map(courses.map((c) => [c.slug, c]));
  const total = new Set([...data.want, ...data.done, ...data.fav]).size;

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ ...data, key: MY_COURSES_KEY }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `run-life-hiroshima-courses-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("ファイルに書き出しました。");
  };
  const importData = async (f: File) => {
    try {
      const d = normalize(JSON.parse(await f.text()), new Set(courses.map((c) => c.slug)));
      if (!d) throw new Error();
      if (total && !window.confirm("いまの記録を、読み込んだファイルの内容で置き換えます。よろしいですか。")) return;
      replace(d);
      setMsg(`読み込みました（${new Set([...d.want, ...d.done, ...d.fav]).size}コース）。`);
    } catch {
      setMsg("読み込めませんでした。このページで書き出したファイルを選んでください。");
    }
  };

  if (!ready) return <p className="mc__empty">読み込んでいます…</p>;
  return (
    <div className="mc">
      {total ? (
        LISTS.map((l) => (
          <section key={l.id} className="mc__list" aria-labelledby={`mc-${l.id}`}>
            <h2 className="mc__h" id={`mc-${l.id}`}>
              {l.label}
            </h2>
            {data[l.id].length ? (
              <ul role="list">
                {data[l.id]
                  .map((s) => bySlug.get(s))
                  .filter((c): c is Item => Boolean(c))
                  .map((c) => (
                    <li key={c.slug} className="mc__item">
                      <Link href={`/courses/${c.slug}`}>
                        <span className="mc__name">{c.name}</span>
                        <span className="mc__meta">
                          {c.area}
                          {c.km != null ? `・${c.km.toFixed(1)}km` : ""}
                        </span>
                      </Link>
                      <button type="button" className="mc__remove" onClick={() => toggle(l.id, c.slug)} aria-label={`${c.name}を「${l.label}」から外す`}>
                        外す
                      </button>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="mc__empty">まだありません。</p>
            )}
          </section>
        ))
      ) : (
        <p className="mc__empty">
          まだ何も保存していません。<Link href="/courses">コース図鑑</Link>の各コースのページで、「走ってみたい」「走ったことがある」「お気に入り」を選ぶと、ここに並びます。
        </p>
      )}
      <section className="mc__data" aria-labelledby="mc-data">
        <h2 className="mc__h" id="mc-data">
          保存について
        </h2>
        <p>
          この記録は、いま使っているブラウザの中（localStorage）だけに保存しています。サーバーには送りません。ブラウザのデータを消したり、別の端末で開いたりすると見えなくなります。残しておきたいときは、ファイルに書き出してください。
        </p>
        <div className="mc__actions">
          <button type="button" className="cm__locate" onClick={exportData} disabled={!total}>
            ファイルに書き出す
          </button>
          <button type="button" className="cm__locate" onClick={() => file.current?.click()}>
            ファイルから読み込む
          </button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
        </div>
        {msg ? (
          <p className="mc__msg" role="status">
            {msg}
          </p>
        ) : null}
      </section>
    </div>
  );
}
