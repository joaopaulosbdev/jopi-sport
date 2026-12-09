'use client';

import React from 'react';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { useStore } from '@/contexts/StoreContext';

export default function LancamentosPage() {
  const { products, catalogStatus } = useStore();
  const newProducts = catalogStatus === 'ready' ? products.filter(p => p.isNew) : [];

  return (
    <div className="py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        <nav className="flex items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-8">
          <Link href="/" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span>/</span>
          <span className="text-[#FFD900]">Lançamentos</span>
        </nav>

        <div className="mb-10 pb-6 border-b border-[#333537]">
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-white font-headline-md leading-tight">
            ÚLTIMOS LANÇAMENTOS
          </h1>
          <p className="text-xs sm:text-sm text-[#c6c9ac] mt-2 max-w-2xl font-mono">
            Confira as novidades recém-chegadas na JOPI SPORT!
          </p>
        </div>

        {catalogStatus === 'loading' && <p>Carregando lançamentos…</p>}
        {catalogStatus === 'error' && <p>Não foi possível consultar os lançamentos.</p>}
        {catalogStatus === 'ready' && !newProducts.length && <p className="text-neutral-300">Nenhum lançamento disponível no momento.</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {newProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
}
