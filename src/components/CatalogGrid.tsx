'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard';
import type { Product } from '@/types';

const pageSize = 20;

export default function CatalogGrid({ items }: { items: Product[] }) {
  const [requested, setRequested] = useState(1);
  const start = React.useRef<HTMLDivElement>(null);
  const pages = Math.ceil(items.length / pageSize);
  const page = Math.min(requested, Math.max(1, pages));
  const offset = (page - 1) * pageSize;
  const first = Math.max(1, Math.min(page - 1, pages - 2));
  const button = 'flex size-10 cursor-pointer items-center justify-center border border-[#333537] font-bold enabled:hover:border-[#FFD900] disabled:cursor-default disabled:opacity-40 aria-[current=page]:bg-[#FFD900] aria-[current=page]:text-black';

  function goTo(next: number) {
    if (next === page || next < 1 || next > pages) return;
    setRequested(next);
    start.current?.focus({ preventScroll: true });
    start.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div ref={start} tabIndex={-1} className="scroll-mt-44 outline-none">
      <p className="sr-only" aria-live="polite">{pages > 0 && `Página ${page} de ${pages}`}</p>
      <div data-catalog-grid className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
        {items.slice(offset, offset + pageSize).map(product => <ProductCard key={product.id} product={product} />)}
      </div>
      {pages > 1 && (
        <nav aria-label="Páginas do catálogo" className="mt-8 flex flex-col items-center gap-3 text-sm text-white">
          <span className="text-xs text-[#c6c9ac]">{offset + 1}–{Math.min(offset + pageSize, items.length)} de {items.length} camisas</span>
          <div className="flex gap-2">
            <button type="button" className={button} disabled={page === 1} aria-label="Página anterior" onClick={() => goTo(page - 1)}><ChevronLeft size={18} /></button>
            {Array.from({ length: Math.min(3, pages) }, (_, i) => first + i).map(number => (
              <button key={number} type="button" className={button} aria-label={`Página ${number}`}
                aria-current={page === number ? 'page' : undefined} onClick={() => goTo(number)}>{number}</button>
            ))}
            <button type="button" className={button} disabled={page === pages} aria-label="Próxima página" onClick={() => goTo(page + 1)}><ChevronRight size={18} /></button>
          </div>
        </nav>
      )}
    </div>
  );
}
