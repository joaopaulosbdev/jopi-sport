'use client';

import { useState } from 'react';
import { type Filters, type FilterGroup } from '@/lib/adminCatalog';
import { ordering, type Sort } from '@/lib/shirtFilters';
import { bulkFields, type BulkChanges } from '@/lib/catalogProduct';

export function AdminFilters({ groups, filters, change, reset, sort, reorder }: {
  groups: FilterGroup[]; filters: Filters; change: (values: Filters) => void;
  reset: () => void; sort: Sort; reorder: (sort: Sort) => void;
}) {
  const [expanded, open] = useState<keyof Filters | null>(null);
  const current = groups.find(g => g.key === expanded);
  const [term, search] = useState('');
  const selected = current && filters[current.key] || [];
  return <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 text-xs text-black">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label className="font-bold">Ordenar por
        <select className="ml-2 rounded border border-neutral-300 bg-white p-2" value={sort} onChange={e=>reorder(e.target.value as Sort)}>
          {Object.entries(ordering).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button type="button" onClick={()=>{reset();open(null);}} className="cursor-pointer py-2 font-bold underline">Limpar filtros</button>
    </div>
    <div className="flex flex-wrap gap-2">
      {groups.map(({key,label})=>{
        const count = filters[key]?.length;
        return <button type="button" key={key} aria-expanded={expanded===key}
          onClick={()=>{open(expanded===key ? null : key);search('');}}
          className={'min-h-9 cursor-pointer rounded-md border px-3 font-bold '+(count ? 'border-[#FFD900] bg-[#FFD900]' : expanded===key ? 'border-black bg-black text-white' : 'border-neutral-300 hover:border-black')}>
          {label}{count ? ' ('+count+')' : ''}</button>;
      })}
    </div>
    {current && <fieldset className="rounded-lg bg-neutral-50 p-3">
      <legend className="font-bold">{current.label}</legend>
      {current.options.length>10 && <input className="mb-2 w-full rounded border border-neutral-300 bg-white p-2" placeholder={'Buscar em '+current.label} value={term} onChange={e=>search(e.target.value)}/>}
      <div className="grid max-h-56 grid-cols-2 gap-x-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-5">
        {current.options.filter(([,label])=>label.toLowerCase().includes(term.toLowerCase())).map(([value,label])=>
          <label key={value} className="flex min-h-10 cursor-pointer items-center gap-2">
            <input type="checkbox" checked={selected.includes(value)} className="size-4 shrink-0 accent-black" onChange={()=>{
              const next = {...filters,[current.key]:selected.includes(value) ? selected.filter(v=>v!==value) : [...selected,value]};
              change(next);
            }}/>{label}
          </label>)}
      </div>
    </fieldset>}
  </div>;
}

export function BulkEditor({ count, save, clear }: {
  count: number; save: (changes: BulkChanges) => Promise<void>; clear: () => void;
}) {
  const [changes, setChanges] = useState<BulkChanges>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const keys = Object.keys(bulkFields) as (keyof BulkChanges)[];
  const actions = keys.filter(key=>changes[key]!==undefined);
  async function apply() {
    const summary = actions.map(key=>(changes[key] ? 'Ativar ' : 'Desativar ')+bulkFields[key]).join('\n');
    if (busy || !actions.length || !window.confirm('Aplicar nas camisas selecionadas ('+count+')?\n\n'+summary+'\n\nOs demais campos serão mantidos.')) return;
    setBusy(true); setError('');
    try { await save(changes); }
    catch { setError('Não foi possível aplicar as alterações. Confira a seleção e tente novamente.'); }
    finally { setBusy(false); }
  }
  return <fieldset disabled={busy} className="space-y-3 border-t border-neutral-200 pt-3">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {keys.map(key=><label key={key} className="block font-semibold">{bulkFields[key]}
        <select className="mt-1 block w-full rounded border border-neutral-300 bg-white p-2.5" value={String(changes[key] ?? '')}
          onChange={e=>{
            const next = {...changes};
            if (!e.target.value) delete next[key]; else next[key]=e.target.value==='true';
            setChanges(next);
          }}>
          <option value="">Manter como está</option><option value="true">Ativar</option><option value="false">Desativar</option>
        </select>
      </label>)}
    </div>
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={!actions.length} onClick={apply} className="min-h-10 cursor-pointer rounded-lg bg-[#FFD900] px-4 font-black disabled:opacity-50">
        {busy ? 'Salvando…' : 'Aplicar em '+count+(count===1?' camisa':' camisas')}</button>
      <button type="button" onClick={clear} className="cursor-pointer underline">Limpar seleção</button>
    </div>
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </fieldset>;
}
