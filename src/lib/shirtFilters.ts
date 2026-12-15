import type { Product } from '@/types';
import { seasonFirst } from './catalogSeasons';

export const types: Record<Product['type'], string> = {
  home: 'Titular (I)', away: 'Reserva (II)', third: '3º uniforme (III)',
  special: 'Edição especial', retro: 'Retrô', training: 'Treino',
};
export const ordering = {
  season: 'Temporada mais recente', newest: 'Lançamentos', discount: 'Maior desconto',
  low: 'Menor preço', high: 'Maior preço',
};
export type Sort = keyof typeof ordering;
const discount = (p: Product) => p.originalPrice ? Math.max(0, 1 - p.price / p.originalPrice) : 0;
export const compare: Record<Sort, (a: Product, b: Product) => number> = {
  season: seasonFirst,
  newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  discount: (a, b) => discount(b) - discount(a),
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
};
