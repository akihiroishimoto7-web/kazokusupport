import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RotationCheck } from "@/components/tools/RotationCheck";
import { brands } from "@/content/brands";
import { publicShoes } from "@/content/shoes";
import { allModels } from "@/lib/shoe-db";
import { allProfiles } from "@/lib/shoe-profile";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "履き分け診断｜いまの靴で足りているか、買い足しは必要か",
  description:
    "持っているランニングシューズと、週の回数・月の距離・練習・目標・予算から、いまの靴で足りているかを判定。足りていれば「買い足し不要」とはっきり答え、足りない役割だけ候補を示します。",
  path: "/tools/rotation",
});

export default function RotationPage() {
  const profiles = allProfiles(publicShoes(), allModels());
  const used = new Set(profiles.map((p) => p.brand));
  return (
    <div className="tool-page">
      <div className="wrap">
        <Breadcrumbs
          items={[
            { name: "診断とツール", path: "/tools" },
            { name: "履き分け診断", path: "/tools/rotation" },
          ]}
        />
      </div>
      <div className="wrap tool-page__inner">
        <header className="tool-page__head">
          <p className="hub__catch">足りているなら、それでいい。</p>
          <h1 className="hub__title">履き分け診断</h1>
          <p className="hub__intro">
            持っている靴と走り方から、いまの靴で足りているかを答えます。足りていれば、買い足しは要りません。足りない役割があるときだけ、候補を示します。入力した内容は、どこにも送られません。
          </p>
        </header>
        <RotationCheck profiles={profiles} brands={Object.fromEntries(brands.filter((b) => used.has(b.id)).map((b) => [b.id, b.name]))} />
        <p className="tool-page__foot">
          <Link href="/tools/my-shoes" className="text-link">
            マイシューズ
          </Link>
          ・
          <Link href="/shoes/next" className="text-link">
            次の一足を、今の一足から
          </Link>
        </p>
      </div>
    </div>
  );
}
