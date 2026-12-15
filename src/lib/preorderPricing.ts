import { displaySizes } from './shirtSizes';
import type { Product } from '@/types';

export function preorderPrice(type: Product['type'], version: Product['version'], premiumSpecial = false) {
  return type === 'retro' || version === 'jogador' || (type === 'special' && premiumSpecial) ? 189.90 : 139.90;
}

export function applyPreorderRules<T extends Pick<Product, 'type' | 'version' | 'isReadyDelivery' | 'price' | 'sizes' | 'premiumSpecial'>>(item: T): T {
  if (item.isReadyDelivery) return item;
  return { ...item, sizes: displaySizes(item.sizes), price: preorderPrice(item.type, item.version, item.premiumSpecial) };
}
