import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

const priceFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "Br0";
  return `Br${priceFormatter.format(numeric)}`;
}

export function getDiscountPercent(price, salePrice) {
  const regular = Number(price);
  const sale = Number(salePrice);
  if (!Number.isFinite(regular) || !Number.isFinite(sale) || regular <= 0) {
    return 0;
  }
  if (sale <= 0 || sale >= regular) return 0;
  return Math.round(((regular - sale) / regular) * 100);
}

export function getEffectivePrice(item) {
  const salePrice = Number(item?.salePrice);
  const price = Number(item?.price);
  if (Number.isFinite(salePrice) && salePrice > 0) {
    return salePrice;
  }
  return Number.isFinite(price) ? price : 0;
}
