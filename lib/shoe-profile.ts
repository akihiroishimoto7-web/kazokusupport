import type { ShoeModel } from "./shoe-db-types.ts";
import type { BrandId, Shoe, ShoePurposeId, ShoeTrait } from "./types.ts";

/**
 * シューズの比較プロフィール（研究所の一元データ）
 * ------------------------------------------------------------------
 * content/shoes.ts（編集の分類）と data/shoes（出典つきの数値）をまとめて、
 * 「今の一足から探す」「ポジショニングマップ」「履き分け診断」「比較表」で同じ値を使う。
 *
 * 数値は出典で確かめたものだけ。重量は計測サイズ・幅・性別の記載を分けて持ち、
 * 同じ条件で量ったものどうしでなければ、差を計算しない。
 */

export type Weight = { g: number; sizeCm: number | null; width: string | null; gender: "メンズ" | "ウィメンズ" | null; label: string };

export type ShoeProfile = {
  /** モデル（世代）の ID。モデル未登録のシリーズは、シリーズの slug */
  id: string;
  series: string;
  brand: BrandId;
  name: string;
  generation: number | null;
  lifecycle: "current" | "previous" | null;
  /** 公式ストアに掲載がない */
  offStore: boolean;
  /** 定価（税込）。確認できなければ null */
  priceJpy: number | null;
  weight: Weight | null;
  dropMm: number | null;
  stackHeelMm: number | null;
  /** 編集上の分類（メーカーの製品分類にもとづく。数値ではない） */
  traits: ShoeTrait[];
  purposes: ShoePurposeId[];
  catch: string;
  similar: string[];
};

/** 「27.0cm」「メンズ28cm」「27.5cm・2E」などの計測条件を読む */
export function parseWeight(g: number, size?: string | null): Weight {
  const s = (size ?? "").normalize("NFKC");
  const cm = s.match(/(\d{2}(?:\.\d)?)\s*cm/);
  const width = s.match(/\b(2E|3E|4E|D|E)\b/)?.[1] ?? null;
  const gender = /メンズ|men/i.test(s) ? "メンズ" : /ウィメンズ|レディース|women/i.test(s) ? "ウィメンズ" : null;
  return { g, sizeCm: cm ? Number(cm[1]) : null, width, gender, label: s ? `${g}g（${s}）` : `${g}g（計測サイズの記載なし）` };
}

/** 同じ条件で量った重さか（サイズが同じで、幅の記載が食い違わない） */
export function sameScale(a: Weight | null, b: Weight | null): boolean {
  if (!a || !b || a.sizeCm == null || b.sizeCm == null) return false;
  if (a.sizeCm !== b.sizeCm) return false;
  if (a.width && b.width && a.width !== b.width) return false;
  return true;
}

/** 重さの差（b − a）。比べられなければ null */
export function weightDiff(a: Weight | null, b: Weight | null): number | null {
  return sameScale(a, b) ? b!.g - a!.g : null;
}

type ModelLike = Pick<ShoeModel, "id" | "series" | "name" | "generation" | "lifecycle" | "specs" | "officialPrice" | "officialListing">;

/** シリーズの現行（または、モデル未登録ならシリーズの編集値）からプロフィールを作る */
export function profileOf(shoe: Shoe, model?: ModelLike | null): ShoeProfile {
  const m = model ?? null;
  const w = m?.specs.weightG ? parseWeight(m.specs.weightG.value, m.specs.weightG.size) : shoe.specs.weightG.value ? parseWeight(shoe.specs.weightG.value, shoe.specs.weightG.size) : null;
  return {
    id: m?.id ?? shoe.slug,
    series: shoe.slug,
    brand: shoe.brand,
    name: m?.name ?? shoe.model ?? shoe.series,
    generation: m?.generation ?? null,
    lifecycle: m?.lifecycle ?? null,
    offStore: m?.officialListing?.status === "gone" || m?.officialListing?.status === "closed",
    priceJpy: m ? (m.officialPrice?.regularPriceJpy ?? null) : (shoe.specs.priceJpy.value ?? null),
    weight: w,
    dropMm: m ? (m.specs.dropMm?.value ?? null) : (shoe.specs.dropMm.value ?? null),
    stackHeelMm: m ? (m.specs.stackHeelMm?.value ?? null) : (shoe.specs.stackHeelMm.value ?? null),
    traits: shoe.traits,
    purposes: shoe.purposes,
    catch: shoe.catch,
    similar: shoe.similar,
  };
}

/** 研究所の全プロフィール：各シリーズの現行（モデル未登録ならシリーズ）＋ 登録済みの前の世代 */
export function allProfiles(shoes: Shoe[], models: ModelLike[]): ShoeProfile[] {
  const out: ShoeProfile[] = [];
  for (const s of shoes) {
    const ms = models.filter((m) => m.series === s.slug);
    if (!ms.length) out.push(profileOf(s, null));
    for (const m of ms) out.push(profileOf(s, m));
  }
  return out;
}

export const TRAIT_LABEL: Record<ShoeTrait, string> = {
  neutral: "ニュートラル",
  stability: "安定性（サポート）",
  soft: "やわらかいクッション",
  "max-cushion": "厚いクッション",
  light: "軽量",
  bouncy: "反発（弾む感覚）",
  plate: "プレート入り",
  budget: "低価格",
  "wide-option": "幅広モデルあり",
};
