import { initialCategories } from '@/data/categories';

const staticLeagues = new Map(initialCategories.filter(c => c.type === 'championship').map(c => [c.slug, c.imageUrl]));

export function championshipUrl(slug: string) {
  return staticLeagues.has(slug) ? `/campeonatos/${slug}/` : `/campeonatos/?liga=${encodeURIComponent(slug)}`;
}

export function leagueLogo(slug: string, image?: string) {
  return image === staticLeagues.get(slug) ? undefined : image;
}
