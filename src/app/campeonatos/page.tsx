'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import ChampionshipSlugPage from './[slug]/client';
import Link from 'next/link';
import CategoryCard from '@/components/CategoryCard';
import { useStore } from '@/contexts/StoreContext';
import { Trophy, ChevronRight, Zap } from 'lucide-react';

export default function CampeonatosPage() {
  return <React.Suspense fallback={<p className="p-8">Carregando campeonatos…</p>}><Championships /></React.Suspense>;
}

function Championships() {
  const { categories } = useStore();
  const slug = useSearchParams().get('liga');
  if (slug) return <ChampionshipSlugPage key={slug} slug={slug} />;
  const championships = categories.filter((c) => c.type === 'championship');
  const southAmerica = championships.filter((c) => c.continent === 'América do Sul');
  const europe = championships.filter((c) => c.continent === 'Europa');
  const others = championships.filter((c) => c.continent !== 'América do Sul' && c.continent !== 'Europa');

  return (
    <div className="page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-4 md:mb-6">
          <Link href="/" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span>/</span>
          <span className="text-[#FFD900]">Clubes & Campeonatos</span>
        </nav>

        {/* Page Header */}
        <div className="section-heading border-b border-[#333537]">
          <div className="inline-flex items-center gap-2 bg-[#1e2021] border border-[#FFD900]/40 text-[#FFD900] px-3 py-1 text-xs font-mono font-bold uppercase mb-3">
            <Zap size={14} className="fill-[#FFD900]" />
            LIGAS & TORNEIOS OFICIAIS
          </div>
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-white font-headline-md leading-tight">
            CAMPEONATOS & CLUBES
          </h1>
          <p className="text-xs sm:text-sm text-[#c6c9ac] mt-2 max-w-2xl font-mono">
            Escolha sua liga favorita e confira os mantos oficiais dos maiores clubes do futebol brasileiro e internacional.
          </p>
        </div>

        {/* América do Sul */}
        {southAmerica.length > 0 && (
          <section className="mb-8 last:mb-0 md:mb-10">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#333537]">
              <span className="w-2.5 h-5 bg-[#FFD900]" />
              <h2 className="text-xl sm:text-2xl font-black uppercase text-white font-headline-sm">
                Futebol Sul-Americano
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
              {southAmerica.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          </section>
        )}

        {/* Europa */}
        {europe.length > 0 && (
          <section className="mb-8 last:mb-0 md:mb-10">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#333537]">
              <span className="w-2.5 h-5 bg-[#FFD900]" />
              <h2 className="text-xl sm:text-2xl font-black uppercase text-white font-headline-sm">
                Futebol Europeu & UCL
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
              {europe.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          </section>
        )}

        {/* Outros */}
        {others.length > 0 && (
          <section className="mb-8 last:mb-0 md:mb-10">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#333537]">
              <span className="w-2.5 h-5 bg-[#FFD900]" />
              <h2 className="text-xl sm:text-2xl font-black uppercase text-white font-headline-sm">
                Outros Campeonatos
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
              {others.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
