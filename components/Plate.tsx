import Image from "next/image";
import { getPhoto } from "@/content/photos";
import { creditText } from "@/components/Photo";

type Props = {
  id: string | null | undefined;
  className?: string;
  /** 表示幅の目安（next/image の sizes） */
  sizes?: string;
  priority?: boolean;
  /** 写真の下に出す説明。false で非表示（その場合も alt は必ず付く） */
  caption?: boolean;
  /** 画面全体の時間に合わせて、少しずつ動かす（スクロール連動） */
  drift?: boolean;
};

/**
 * 図版（Plate）。写真集の一枚のように扱う写真。
 * - 縦横比とトリミングは CSS（className）で決める。画面幅ごとに構図を変えられる
 * - 色は控えめに整える（styles/atelier.css の .plate img）
 * - 撮影者のクレジットは必ず残す。広島以外の写真は「イメージ」と明記する
 */
export function Plate({ id, className = "", sizes = "100vw", priority, caption = true, drift }: Props) {
  const p = getPhoto(id);
  if (!p) return null;
  const where = p.isHiroshima ? p.caption ?? p.place : `${p.caption ?? ""}（イメージ写真・${p.place.replace("（広島ではありません）", "")}）`;
  return (
    <figure className={`pic ${drift ? "pic--drift" : ""} ${className}`}>
      <div className="pic__frame">
        <Image
          src={p.src}
          alt={p.alt}
          fill
          sizes={sizes}
          priority={priority}
          style={{ objectFit: "cover", objectPosition: p.focus ?? "50% 50%" }}
        />
      </div>
      {caption ? (
        <figcaption className="pic__cap">
          <span>{where}</span>
          {p.credit.kind === "licensed" ? (
            <a href={p.credit.sourceUrl} target="_blank" rel="noopener noreferrer">
              {creditText(p)}
            </a>
          ) : (
            <span>{creditText(p)}</span>
          )}
        </figcaption>
      ) : null}
    </figure>
  );
}
