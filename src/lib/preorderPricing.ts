import { displaySizes } from './shirtSizes';
import type { Product } from '@/types';

export function preorderPrice(type: Product['type'], version: Product['version']) {
  if (type === 'retro') return 189.90;
  if (type === 'special') return 139.90;
  return version === 'jogador' ? 189.90 : 139.90;
}

export function applyPreorderRules<T extends Pick<Product, 'type' | 'version' | 'isReadyDelivery' | 'price' | 'sizes'>>(item: T): T {
  if (item.isReadyDelivery) return item;
  return { ...item, sizes: displaySizes(item.sizes), price: preorderPrice(item.type, item.version), originalPrice: undefined };
}
