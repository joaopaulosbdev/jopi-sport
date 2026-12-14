import type { Product } from '@/types';

export const preorderPrice: Record<Product['version'], number> = {
  torcedor: 139.90,
  jogador: 189.90,
};

export function applyPreorderPrice<T extends Pick<Product, 'version' | 'isReadyDelivery' | 'price'>>(item: T): T {
  if (item.isReadyDelivery) return item;
  return { ...item, price: preorderPrice[item.version], originalPrice: undefined };
}
