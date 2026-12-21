import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CoursePlanner } from "@/components/CoursePlanner";
import { publicCourses } from "@/content/courses";
import { courseSummary } from "@/lib/course-stats";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "今日の一本｜時間と気分とペースから、広島のコースを選ぶ",
  description: "走れる時間、今日の気分、走るペース。3つを選ぶと、広島ランニングコース図鑑から合うコースを最大3本、理由とともに提案します。",
  path: "/courses/today",
});

export default function TodayPage() {
  const list = publicCourses().map((c) => courseSummary(c));
  return (
    <div className="wrap cp-page">
      <Breadcrumbs
        items={[
          { name: "広島ランニングコース図鑑", path: "/courses" },
          { name: "今日の一本", path: "/courses/today" },
        ]}
      />
      <header className="cp-page__head">
        <p className="cp-page__kicker">今日の一本</p>
        <h1 className="cp-page__title">今日は、どんなふうに走りたいですか。</h1>
      </header>
      <CoursePlanner courses={list} />
    </div>
  );
}
