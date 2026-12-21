"use client";
import Link from "next/link";
import { LISTS, useMyCourses } from "@/lib/my-courses";

/** コース詳細：走ってみたい・走ったことがある・お気に入り（この端末だけに保存） */
export function CourseSave({ slug }: { slug: string }) {
  const { data, ready, toggle } = useMyCourses();
  return (
    <div className="cs">
      <div className="cs__buttons" role="group" aria-label="このコースを、自分の図鑑に">
        {LISTS.map((l) => (
          <button key={l.id} type="button" className="cf__chip" aria-pressed={ready && data[l.id].includes(slug)} onClick={() => toggle(l.id, slug)} disabled={!ready}>
            {l.label}
          </button>
        ))}
      </div>
      <p className="cs__note">
        この端末の中だけに保存します。<Link href="/courses/mine">自分の図鑑を見る</Link>
      </p>
    </div>
  );
}
