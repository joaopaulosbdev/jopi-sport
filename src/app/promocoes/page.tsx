'use client';
import FilteredCatalog from '@/components/FilteredCatalog';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/contexts/StoreContext';
import { Flame } from 'lucide-react';

export default function PromocoesPage() {
  const { products } = useStore();
  const promoProducts = products.filter(
    (p) => p.originalPrice && p.originalPrice > p.price
  );

  return (
    <div className="page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-4 md:mb-6">
          <Link href="/" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span>/</span>
          <span className="text-[#FFD900]">Promoções</span>
        </nav>

        <div className="section-heading border-b border-[#333537]">
          <div className="inline-flex items-center gap-2 bg-[#1e2021] border border-[#ffb4ab]/40 text-[#ffb4ab] px-3 py-1 text-xs font-mono font-bold uppercase mb-3">
            <Flame size={14} className="fill-[#ffb4ab]" />
            OFERTAS RELÂMPAGO
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-white font-headline-md leading-tight">
            OFERTAS & PROMOÇÕES
          </h1>
          <p className="text-xs sm:text-sm text-[#c6c9ac] mt-2 max-w-2xl font-mono">
            Garanta seu manto oficial com descontos imperdíveis e 5% OFF extra no PIX!
          </p>
        </div>

        <FilteredCatalog items={promoProducts.length ? promoProducts : products.slice(0, 8)} />
      </div>
    </div>
  );
}
