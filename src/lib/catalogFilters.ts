import type { Category, Product } from '@/types';

export interface CatalogFilter {
  id: string;
  label: string;
  matches: (product: Product) => boolean;
}

export function filterId(kind: string, value: string) {
  return kind + ':' + encodeURIComponent(value.trim().toLowerCase());
}

export function productFilters(products: Product[]): CatalogFilter[] {
  const options = new Map<string, CatalogFilter>();
  for (const field of ['team', 'season'] as const) {
    for (const product of products) {
      const label = product[field].trim();
      if (!label) continue;
      const id = filterId(field, label);
      options.set(id, {id, label, matches: p => filterId(field, p[field]) === id});
    }
  }
  return [...options.values()];
}

export function categoryFilters(categories: Category[]): CatalogFilter[] {
  return categories.map(c => ({
    id: filterId('category', c.slug), label: c.name,
    matches: p => p.subcategory.toLowerCase() === c.slug.toLowerCase(),
  }));
}

export const generalFilters: CatalogFilter[] = [
  {id:'group:europe', label:'Europeus', matches:p=>p.category === 'championship' && p.subcategory !== 'brasileirao'},
  {id:'group:national', label:'Seleções', matches:p=>p.category === 'national'},
  {id:'delivery:ready', label:'Pronta entrega', matches:p=>p.isReadyDelivery},
  {id:'delivery:order', label:'Sob encomenda', matches:p=>!p.isReadyDelivery},
  {id:'gender:female', label:'Feminina', matches:p=>p.gender === 'Feminino'},
  {id:'gender:male', label:'Masculino', matches:p=>p.gender === 'Masculino'},
  {id:'version:torcedor', label:'Torcedor', matches:p=>p.version === 'torcedor'},
  {id:'version:jogador', label:'Jogador', matches:p=>p.version === 'jogador'},
];
