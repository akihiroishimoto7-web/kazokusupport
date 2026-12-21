import type { SaleInfo, SaleItem } from "./types.ts";

/**
 * セール情報の表示条件（tests/sales.test.mjs）。
 * - 終わったセール、在庫がない商品、確認期限（verifyBy）を過ぎた商品は出さない
 * - New Balance のメンズは、標準幅（D）だけを出す（2E・4E・幅の記載なしは出さない）
 * - ポイント還元は価格に混ぜない（discountRate は販売価格と希望小売価格だけで計算）
 */

export const isActiveSale = (s: SaleInfo, today: string) => s.endsAt >= today && (!s.startsAt || s.startsAt <= today);

export function isStandardWidthNB(i: Pick<SaleItem, "width" | "gender">, brand: string): boolean {
  if (brand !== "newbalance" || i.gender !== "メンズ") return true;
  const w = i.width.normalize("NFKC").trim().toUpperCase();
  return w === "D" || w === "標準" || w === "標準(D)" || w === "D(標準)";
}

export function isShowableItem(i: SaleItem, brand: string, today: string): boolean {
  if (!i.inStock) return false;
  if (i.verifyBy < today) return false;
  if (i.endsAt && i.endsAt < today) return false;
  if (!(i.priceJpy > 0 && i.msrpJpy > 0 && i.priceJpy <= i.msrpJpy)) return false;
  return isStandardWidthNB(i, brand);
}

/** 希望小売価格からの値引き率（%）。ポイントは含めない */
export const saleDiscount = (i: Pick<SaleItem, "msrpJpy" | "priceJpy">) => Math.round((1 - i.priceJpy / i.msrpJpy) * 100);

export function activeSales(sales: SaleInfo[], brandOf: (shoe: string) => string, today: string): SaleInfo[] {
  return sales.filter((s) => isActiveSale(s, today)).map((s) => ({ ...s, items: s.items?.filter((i) => isShowableItem(i, brandOf(i.shoe), today)) }));
}
