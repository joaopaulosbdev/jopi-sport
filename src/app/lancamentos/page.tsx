'use client';
import FilteredCatalog from '@/components/FilteredCatalog';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/contexts/StoreContext';

export default function LancamentosPage() {
  const { products } = useStore();
  const newProducts = products.filter(p => p.isNew);

  return (
    <div className="page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-4 md:mb-6">
          <Link href="/" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span>/</span>
          <span className="text-[#FFD900]">Lançamentos</span>
        </nav>

        <div className="section-heading border-b border-[#333537]">
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-white font-headline-md leading-tight">
            ÚLTIMOS LANÇAMENTOS
          </h1>
          <p className="text-xs sm:text-sm text-[#c6c9ac] mt-2 max-w-2xl font-mono">
            Confira as novidades recém-chegadas na JOPI SPORT!
          </p>
        </div>

        <FilteredCatalog items={newProducts} />
      </div>
    </div>
  );
}
