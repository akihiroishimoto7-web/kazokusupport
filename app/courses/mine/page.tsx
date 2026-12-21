import { Breadcrumbs } from "@/components/Breadcrumbs";
import { MyCoursesView } from "@/components/MyCoursesView";
import { publicCourses } from "@/content/courses";
import { courseStats } from "@/lib/course-stats";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "自分だけのコース図鑑",
  description: "走ってみたいコース、走ったことのあるコース、お気に入り。登録なしで、この端末の中だけに保存できます。",
  path: "/courses/mine",
  noindex: true,
});

export default function MinePage() {
  const courses = publicCourses().map((c) => {
    const s = courseStats(c);
    return { slug: c.slug, name: c.name, area: c.area, km: s ? +s.distanceKm.toFixed(1) : null };
  });
  return (
    <div className="wrap cp-page">
      <Breadcrumbs
        items={[
          { name: "広島ランニングコース図鑑", path: "/courses" },
          { name: "自分だけのコース図鑑", path: "/courses/mine" },
        ]}
      />
      <header className="cp-page__head">
        <p className="cp-page__kicker">自分だけのコース図鑑</p>
        <h1 className="cp-page__title">広島の街を、少しずつ。</h1>
      </header>
      <MyCoursesView courses={courses} />
    </div>
  );
}
