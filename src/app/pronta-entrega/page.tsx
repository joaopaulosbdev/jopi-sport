'use client';

import Link from 'next/link';
import FilteredCatalog from '@/components/FilteredCatalog';
import { useStore } from '@/contexts/StoreContext';

export default function ProntaEntregaPage() {
  const { products } = useStore();

  return (
    <div className="page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        <nav aria-label="Caminho de navegação" className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-4 md:mb-6">
          <Link href="/#camisas" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span aria-hidden>/</span>
          <span aria-current="page" className="text-[#FFD900]">Pronta entrega</span>
        </nav>
        <div className="section-heading border-b border-[#333537]">
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-white font-headline-md leading-tight">
            Camisas à pronta entrega
          </h1>
          <p className="text-xs sm:text-sm text-[#c6c9ac] mt-2 font-mono">Envio rápido, camisas com estoque no Brasil.</p>
        </div>
        <FilteredCatalog items={products} clubs readyOnlyPage />
      </div>
    </div>
  );
}
