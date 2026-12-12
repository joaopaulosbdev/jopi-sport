'use client';

import { CalendarDays, ChevronDown } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

const rowHeight = 36;
const first = 1900;
const last = 2100;
const years = Array.from({ length: last - first + 1 }, (_, index) => first + index);
const validYear = (year: number) => year >= first && year <= last;
const season = (year: number) => `${String(year).padStart(4, '0')}/${String((year + 1) % 100).padStart(2, '0')}`;

export default function SeasonPicker({ value, onChange }: { value: string; onChange: (season: string) => void }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searched = Number(query);
  const center = validYear(searched) ? searched : Number.parseInt(value, 10);

  useLayoutEffect(() => {
    if (open && list.current) list.current.scrollTop = Math.max(0, center - first - 2) * rowHeight;
  }, [open, center, query]);

  function select(year: number) {
    if (!validYear(year)) return;
    onChange(season(year));
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div className="relative text-xs text-black" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }} onKeyDown={e => {
      if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    }}>
      <button id="product-season" ref={trigger} type="button" aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-lg border border-neutral-300 bg-[#F8F9FA] px-3 py-2 font-bold"
        onClick={() => {
          setQuery('');
          setOpen(!open);
        }}>
        <CalendarDays size={16} aria-hidden />{value}<ChevronDown size={15} className="ml-auto" aria-hidden />
      </button>
      {open && <div className="absolute top-full z-30 mt-1 w-full max-w-64 rounded-lg border border-neutral-300 bg-white p-2 shadow-xl">
        <input autoFocus inputMode="numeric" aria-label="Buscar ano inicial" placeholder="Ano de 1900 a 2100" value={query}
          className="mb-1 w-full rounded border border-neutral-300 bg-neutral-50 p-2 text-black"
          onChange={e => setQuery(e.target.value.replace(/\D/g, '').slice(0, 4))}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); select(searched); }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              list.current?.querySelectorAll('button')[Math.ceil(list.current.scrollTop / rowHeight)]?.focus();
            }
          }} />
        {query.length === 4 && !validYear(searched) && (
          <p role="alert" className="pb-1 text-red-700">Escolha um ano entre 1900 e 2100.</p>
        )}
        <div ref={list} className="h-[180px] overflow-y-auto overscroll-contain">
          {years.map(year => (
            <button key={year} type="button" aria-pressed={season(year) === value}
              className="block h-[36px] w-full rounded font-bold tabular-nums hover:bg-neutral-100 aria-pressed:bg-[#FFD900]"
              onKeyDown={e => {
                if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
                e.preventDefault();
                const next = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling;
                if (next instanceof HTMLElement) next.focus();
              }}
              onClick={() => select(year)}>{season(year)}</button>
          ))}
        </div>
      </div>}
    </div>
  );
}
