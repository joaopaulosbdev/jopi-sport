import type { Product } from '@/types';

function seasonRank(season: string) {
  const match = season.trim().match(/^(\d{2}|\d{4})(?:\/(\d{2}|\d{4}))?$/);
  if (!match) return 0;
  const year = Number(match[1]) + (match[1].length === 2 ? 2000 : 0);
  if (!match[2]) return year * 1000;
  // Uma temporada como 2026/27 precede o ano avulso 2026.
  const duration = (Number(match[2]) - year % 100 + 100) % 100;
  return year * 1000 + 1 + duration;
}

export function seasonFirst(a: Product, b: Product) {
  return seasonRank(b.season) - seasonRank(a.season)
    || (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
}

export function seasonOptions(products: Product[]) {
  const seasons = [...new Set(products.map(p => p.season))].sort((a, b) => seasonRank(b) - seasonRank(a));
  const recent = seasons.slice(0, 5);
  return { recent, hasOlder: seasons.length > recent.length };
}

export function matchesSeason(season: string, selected: string, recent: string[]) {
  if (selected === 'all') return true;
  return selected === 'older' ? !recent.includes(season) : season === selected;
}
