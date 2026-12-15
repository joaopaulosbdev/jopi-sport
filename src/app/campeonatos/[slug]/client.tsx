'use client';
import FilteredCatalog from '@/components/FilteredCatalog';

import { useMemo } from 'react';
import Link from 'next/link';
import CatalogPhoto from '@/components/CatalogPhoto';
import { useStore } from '@/contexts/StoreContext';
import { ArrowLeft, Trophy } from 'lucide-react';

interface Props {
  slug: string;
}

export default function ChampionshipSlugPage({ slug }: Props) {
  const { products, categories, categoryStatus } = useStore();

  const category = categories.find((c) => c.type === 'championship' && c.slug === slug);
  const categoryProducts = useMemo(() => {
    return products.filter((p) => p.subcategory.toLowerCase() === slug.toLowerCase());
  }, [products, slug]);

  if (!category && categoryStatus === 'loading') return <p role="status" className="p-8">Carregando categoria…</p>;
  if (!category && categoryStatus === 'error') return <p role="alert" className="p-8">Não foi possível carregar a categoria.</p>;
  if (!category) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="bg-[#1e2021] border border-[#333537] p-5 sm:p-8 text-center max-w-md w-full shadow-2xl">
          <div className="w-16 h-16 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center mx-auto mb-3">
            <Trophy size={32} />
          </div>
          <h1 className="text-xl font-bold uppercase text-white font-headline-sm mb-1">
            Campeonato não encontrado
          </h1>
          <p className="text-xs text-[#c6c9ac] mb-6 font-mono">Não localizamos a liga solicitada.</p>
          <Link
            href="/campeonatos"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#FFD900] text-[#121415] text-xs font-black uppercase tracking-wider"
          >
            <ArrowLeft size={15} /> Voltar para Campeonatos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-4 md:mb-6">
          <Link href="/" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span>/</span>
          <Link href="/campeonatos" className="hover:text-[#FFD900] transition-colors">Campeonatos</Link>
          <span>/</span>
          <span className="text-[#FFD900]">{category.name}</span>
        </nav>

        {/* Header Banner */}
        <div className="bg-[#1e2021] border border-[#333537] p-4 sm:p-6 mb-5 md:mb-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-16 h-16 bg-surface-container flex items-center justify-center overflow-hidden shrink-0 p-1">
              {category.imageUrl ? (
                <CatalogPhoto src={category.imageUrl} alt={category.name} className="w-full h-full object-contain" />
              ) : (
                <Trophy size={28} className="text-[#FFD900]" />
              )}
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono font-bold text-[#FFD900] tracking-widest mb-0.5">
                {category.country || category.continent}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white font-headline-md">
                {category.name}
              </h1>
              <p className="text-[#c6c9ac] text-xs mt-0.5 font-mono">
                Mantos titulares, reservas e edições especiais dos maiores clubes
              </p>
            </div>
          </div>
        </div>

        <FilteredCatalog key={slug} clubs items={categoryProducts} />
      </div>
    </div>
  );
}
