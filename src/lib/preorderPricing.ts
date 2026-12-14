import { displaySizes } from './shirtSizes';
import type { Product } from '@/types';

export const preorderPrice: Record<Product['version'], number> = {
  torcedor: 139.90,
  jogador: 189.90,
};

export function applyPreorderRules<T extends Pick<Product, 'version' | 'isReadyDelivery' | 'price' | 'sizes'>>(item: T): T {
  if (item.isReadyDelivery) return item;
  return { ...item, sizes: displaySizes(item.sizes), price: preorderPrice[item.version], originalPrice: undefined };
}
