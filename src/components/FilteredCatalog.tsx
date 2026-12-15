'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { seasonFirst, seasonOptions, matchesSeason } from '@/lib/catalogSeasons';
import { genderNames } from '@/lib/productTitle';
import type { Product } from '@/types';
import CatalogGrid from './CatalogGrid';
import ReadyDeliverySwitch, { useReadyDelivery } from './ReadyDeliverySwitch';

const types: Record<Product['type'], string> = {
  home: 'Titular (I)', away: 'Reserva (II)', third: '3º uniforme (III)',
  special: 'Edição especial', retro: 'Retrô', training: 'Treino',
};
const ordering = {
  season: 'Temporada mais recente', newest: 'Lançamentos', discount: 'Maior desconto',
  low: 'Menor preço', high: 'Maior preço',
};
type Group = 'team' | 'season' | 'type' | 'gender' | 'version';
const empty: Record<Group, string[]> = { team: [], season: [], type: [], gender: [], version: [] };
type Sort = keyof typeof ordering;
const discount = (p: Product) => p.originalPrice ? Math.max(0, 1 - p.price / p.originalPrice) : 0;
const compare: Record<Sort, (a: Product, b: Product) => number> = {
  season: seasonFirst,
  newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  discount: (a, b) => discount(b) - discount(a),
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
};

export default function FilteredCatalog({ items: catalog, clubs = false, readyOnlyPage = false }: {
  items: Product[]; clubs?: boolean; readyOnlyPage?: boolean;
}) {
  const [selected, setSelected] = useState(empty);
  const [sort, setSort] = useState<Sort>('season');
  const [expanded, setExpanded] = useState<Group | 'order' | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { readyOnly, setReadyOnly, visible, status } = useReadyDelivery(catalog, readyOnlyPage);
  const items = readyOnlyPage ? visible : catalog;
  const teams = clubs ? [...new Set(items.map(p => p.team))].sort((a,b) => a.localeCompare(b, 'pt-BR')) : [];
  const seasons = seasonOptions(selected.team.length ? items.filter(p => selected.team.includes(p.team)) : items);
  const groups: { key: Group; label: string; options: string[][] }[] = [
    { key: 'team', label: readyOnlyPage ? 'Clube ou seleção' : 'Clube', options: teams.map(t => [t,t]) },
    { key: 'season', label: 'Temporada', options: [
      ...seasons.recent.map(s => [s,s]), ...(seasons.hasOlder ? [['older','Demais temporadas']] : []),
    ] },
    { key: 'type', label: 'Tipo de camisa', options: Object.entries(types) },
    { key: 'gender', label: 'Gênero', options: Object.entries(genderNames) },
    { key: 'version', label: 'Versão', options: [['torcedor','Torcedor'],['jogador','Jogador']] },
  ];
  const count = Object.values(selected).reduce((sum, a) => sum + a.length, 0) + Number(readyOnly && !readyOnlyPage);
  const result = visible.filter(p =>
    (!selected.team.length || selected.team.includes(p.team)) &&
    (!selected.season.length || selected.season.some(s => matchesSeason(p.season, s, seasons.recent))) &&
    (!selected.type.length || selected.type.includes(p.type)) &&
    (!selected.gender.length || selected.gender.includes(p.gender ?? '')) &&
    (!selected.version.length || selected.version.includes(p.version))
  ).sort((a,b) => compare[sort](a,b) || seasonFirst(a,b));

  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const close = () => { if (media.matches) drawer.current?.close(); };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);

  function clear() {
    setSelected(empty);
    setReadyOnly(false);
    setSort('season');
  }

  function toggle(key: Group, value: string) {
    const values = selected[key];
    const next = { ...selected, [key]: values.includes(value) ? values.filter(v => v !== value) : [...values, value] };
    if (key === 'team') {
      const updated = seasonOptions(next.team.length ? items.filter(p => next.team.includes(p.team)) : items);
      next.season = next.season.filter(s => s === 'older' ? updated.hasOlder : updated.recent.includes(s));
    }
    setSelected(next);
  }

  const sections = [
    { key: 'order' as const, label: 'Ordenar por', options: Object.entries(ordering) },
    ...groups.filter(group => group.options.length > 0),
  ];
  function choices(section: typeof sections[number], mobile: boolean) {
    const { key, options } = section;
    return options.map(([value, label]) => {
      const checked = key === 'order' ? sort === value : selected[key].includes(value);
      return (
        <label key={value} className="flex cursor-pointer items-center gap-3 min-h-11 text-sm hover:text-[#FFD900]">
          <input type={key === 'order' ? 'radio' : 'checkbox'} name={(mobile ? 'drawer-' : 'bar-') + key}
            value={value} checked={checked} className="size-[18px] shrink-0 cursor-pointer accent-[#FFD900]"
            onChange={() => key === 'order' ? setSort(value as Sort) : toggle(key, value)} />
          <span className={checked ? 'text-[#FFD900] font-bold' : ''}>{label}</span>
        </label>
      );
    });
  }
  const current = sections.find(section => section.key === expanded);
  const total = result.length + (result.length === 1 ? ' camisa' : ' camisas');
  const reset = <button type="button" onClick={clear} disabled={!count && sort === 'season'}
    className="min-h-11 cursor-pointer text-xs text-[#FFD900] font-bold hover:underline disabled:opacity-40">Limpar filtros</button>;
  const delivery = !readyOnlyPage && <ReadyDeliverySwitch checked={readyOnly} onChange={setReadyOnly} />;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        {delivery}
        <button type="button" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}
          className="md:hidden inline-flex items-center gap-2 min-h-11 bg-[#FFD900] text-black font-bold text-xs uppercase px-3">
          <SlidersHorizontal size={16} /> Filtros{count ? ' (' + count + ')' : ''}
        </button>
        <div className="hidden md:flex items-center gap-5">
          <span aria-live="polite" className="font-mono text-xs text-[#c6c9ac]">{total}</span>
          {reset}
        </div>
      </div>
      <div className="hidden md:block bg-[#1e2021] border border-[#333537] mb-6">
        <div className="flex flex-wrap">
          {sections.map(({ key, label }) => {
            const active = key === 'order' ? sort !== 'season' : selected[key].length;
            return (
              <button key={key} type="button" aria-expanded={expanded === key}
                onClick={() => setExpanded(expanded === key ? null : key)}
                className={'flex flex-auto min-h-12 items-center justify-between gap-2 px-4 cursor-pointer text-sm font-bold hover:text-[#FFD900] aria-expanded:bg-[#121415] aria-expanded:text-[#FFD900] ' + (active ? 'text-[#FFD900]' : 'text-white')}>
                {label}{key !== 'order' && active ? ' (' + active + ')' : ''}
                <ChevronDown size={16} className={expanded === key ? 'rotate-180' : ''} />
              </button>
            );
          })}
        </div>
        {current && <div role="group" aria-label={current.label} className="border-t border-[#333537] grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 px-4 py-2 max-h-60 overflow-auto">
          {choices(current, false)}
        </div>}
      </div>
      <dialog ref={drawer} aria-labelledby={titleId} className="catalog-drawer backdrop:bg-black/65"
        onClick={event => { if (event.target === event.currentTarget && event.clientX >= event.currentTarget.getBoundingClientRect().right) event.currentTarget.close(); }}>
        <div className="flex flex-col h-full">
          <header className="flex items-center justify-between pl-5 pr-2 py-2 border-b border-[#333537]">
            <h2 id={titleId} className="font-headline-md text-xl uppercase border-l-4 border-[#FFD900] pl-3">Filtros</h2>
            <button type="button" aria-label="Fechar filtros" className="grid place-items-center size-11" onClick={() => drawer.current?.close()}><X size={22} /></button>
          </header>
          <div className="overflow-y-auto overscroll-contain px-5 flex-1">
            {delivery && <div className="py-3 border-b border-[#333537]">{delivery}</div>}
            {sections.map(section => {
              const { key, label } = section;
              const n = key === 'order' ? 0 : selected[key].length;
              return (
                <details key={key} open={key === 'order'} className="group border-b border-[#333537]">
                  <summary className="flex justify-between items-center cursor-pointer min-h-14 font-bold list-none [&::-webkit-details-marker]:hidden">
                    <span>{label}{n > 0 && <span className="text-[#FFD900]"> ({n})</span>}</span>
                    <ChevronDown size={18} className="group-open:rotate-180" />
                  </summary>
                  <div className="pb-3">{choices(section, true)}</div>
                </details>
              );
            })}
          </div>
          <footer className="flex items-center gap-4 p-4 border-t border-[#333537] bg-[#1e2021]">
            {reset}
            <button type="button" aria-live="polite" className="flex-1 min-h-11 px-1 bg-[#FFD900] font-black text-xs text-black uppercase"
              onClick={() => drawer.current?.close()}>Ver {total}</button>
          </footer>
        </div>
      </dialog>
      {status === 'loading' ? <p role="status">Carregando camisas…</p> : status === 'error' ?
        <p role="alert">Não foi possível consultar a disponibilidade.</p> : result.length ?
        <CatalogGrid key={JSON.stringify([selected, sort, readyOnly])} items={result} /> :
        <div className="text-center py-8"><p role="status">{count ? 'Nenhuma camisa encontrada com esses filtros.' : 'Nenhuma camisa disponível no momento.'}</p>
          {count > 0 && <button type="button" className="cursor-pointer py-3 text-[#FFD900] font-bold text-sm" onClick={clear}>Mostrar todas as camisas</button>}
        </div>}
    </>
  );
}
