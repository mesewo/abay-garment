import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function getEffectivePrice(item) {
  const salePrice = Number(item?.salePrice);
  const price = Number(item?.price);
  if (Number.isFinite(salePrice) && salePrice > 0) {
    return salePrice;
  }
  return Number.isFinite(price) ? price : 0;
}
