import type { Category, Product } from '@/types';
import { bulkFields } from './catalogProduct';
import { productTitle, genderNames } from './productTitle';
import { seasonFirst, seasonOptions, matchesSeason } from './catalogSeasons';
import { types, compare, type Sort } from './shirtFilters';

export type Filters = Partial<Record<'delivery' | 'subcategory' | 'team' | 'season' | 'type' | 'gender' | 'version' | keyof typeof bulkFields, string[]>>;
export type FilterGroup = { key: keyof Filters; label: string; options: string[][] };
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replaceAll('-', ' ');
const distinct = (list: string[]) => [...new Set(list.filter(Boolean))].sort((a,b) => a.localeCompare(b, 'pt-BR'));

export function adminCatalog(items: Product[], categories: Category[], filters: Filters, query: string, sort: Sort) {
  const terms = normalize(query).trim().split(/\s+/);
  const seasons = seasonOptions(filters.team?.length ? items.filter(p => filters.team?.includes(p.team)) : items);
  const groups: FilterGroup[] = [
    {key:'delivery', label:'Disponibilidade', options:[['ready','Pronta entrega'],['order','Sob encomenda']]},
    {key:'subcategory', label:'Liga ou seleção', options:distinct(items.map(p=>p.subcategory)).map(slug=>[slug,categories.find(c=>c.slug===slug)?.name ?? slug])},
    {key:'team', label:'Clube ou seleção', options:distinct(items.map(p=>p.team)).map(t=>[t,t])},
    {key:'season', label:'Temporada', options:[...seasons.recent.map(s=>[s,s]), ...(seasons.hasOlder ? [['older','Demais temporadas']] : [])]},
    {key:'type', label:'Tipo de camisa', options:Object.entries(types)},
    {key:'gender', label:'Gênero', options:Object.entries(genderNames)},
    {key:'version', label:'Versão', options:[['torcedor','Torcedor'],['jogador','Jogador']]},
  ];
  for (const key of Object.keys(bulkFields) as (keyof typeof bulkFields)[]) {
    groups.push({key, label:bulkFields[key], options:[['true','Sim'],['false','Não']]});
  }
  const keys = Object.keys(filters) as (keyof Filters)[];
  const result = items.filter(p => {
    if (!keys.every(key => {
      const values = filters[key];
      if (!values?.length) return true;
      if (key === 'season') return values.some(s=>matchesSeason(p.season,s,seasons.recent));
      if (key === 'delivery') return values.includes(p.isReadyDelivery ? 'ready' : 'order');
      if (key === 'hasCustomizationOption') return values.includes(String(p.hasCustomizationOption !== false));
      return values.includes(String(p[key] ?? ''));
    })) return false;
    const text = normalize([productTitle(p), p.team, p.season, p.version, p.subcategory, p.category === 'national' ? 'seleções' : ''].join(' '));
    return terms.every(term => text.includes(term));
  }).sort((a,b)=>compare[sort](a,b) || seasonFirst(a,b));
  return { groups, result };
}
