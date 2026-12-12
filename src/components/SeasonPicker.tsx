'use client';

import { CalendarDays, ChevronDown } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';

const rowHeight = 36;
const season = (year: number) => `${String(year).padStart(4, '0')}/${String((year + 1) % 100).padStart(2, '0')}`;

export default function SeasonPicker({ value, onChange }: { value: string; onChange: (season: string) => void }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [center, setCenter] = useState(2026);
  const [query, setQuery] = useState('');
  const first = Math.max(1, center - 30);
  const offset = useRef(0);

  useLayoutEffect(() => {
    if (open && list.current) list.current.scrollTop = Math.max(0, center - first - 2) * rowHeight + offset.current;
  }, [open, center, first]);

  function select(year: number) {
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
          offset.current = 0;
          setCenter(Number.parseInt(value, 10) || new Date().getFullYear());
          setQuery('');
          setOpen(!open);
        }}>
        <CalendarDays size={16} aria-hidden />{value}<ChevronDown size={15} className="ml-auto" aria-hidden />
      </button>
      {open && <div className="absolute top-full z-30 mt-1 w-full max-w-64 rounded-lg border border-neutral-300 bg-white p-2 shadow-xl">
        <input autoFocus inputMode="numeric" aria-label="Buscar ano inicial" placeholder="Ir para o ano" value={query}
          className="mb-1 w-full rounded border border-neutral-300 bg-neutral-50 p-2 text-black"
          onChange={e => {
            const text = e.target.value.replace(/\D/g, '').slice(0, 6);
            setQuery(text);
            if (Number(text)) { offset.current = 0; setCenter(Number(text)); }
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); if (Number(query)) select(Number(query)); }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              list.current?.querySelectorAll('button')[Math.ceil(list.current.scrollTop / rowHeight)]?.focus();
            }
          }} />
        <div ref={list} className="h-[180px] overflow-y-auto overscroll-contain [overflow-anchor:none]"
          onScroll={e => {
            const {scrollTop, scrollHeight, clientHeight} = e.currentTarget;
            if ((scrollTop < 5 * rowHeight && first > 1) || scrollTop > scrollHeight - clientHeight - 5 * rowHeight) {
              offset.current = scrollTop % rowHeight;
              setCenter(first + Math.floor(scrollTop / rowHeight) + 2);
            }
          }}>
          {Array.from({length: 61}, (_, i) => first + i).map(year => (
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
