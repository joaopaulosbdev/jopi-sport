'use client';
import { seasonFirst } from '@/lib/catalogSeasons';
import CatalogGrid from '@/components/CatalogGrid';
import ShirtTypeFilter, { type ShirtTypeValue } from '@/components/ShirtTypeFilter';
import GenderFilter from '@/components/GenderFilter';
import type { GenderFilterValue } from '@/lib/productTitle';

import React from 'react';
import Link from 'next/link';
import ReadyDeliverySwitch, { useReadyDelivery } from '@/components/ReadyDeliverySwitch';
import { useStore } from '@/contexts/StoreContext';
import { Flame } from 'lucide-react';

export default function PromocoesPage() {
  const [shirtType, setShirtType] = React.useState<ShirtTypeValue>('all');
  const [genderFilter, setGenderFilter] = React.useState<GenderFilterValue>('all');
  const { products } = useStore();
  const promoProducts = products.filter(
    (p) => p.originalPrice && p.originalPrice > p.price
  );

  const { readyOnly, setReadyOnly, visible: available, status } = useReadyDelivery(promoProducts.length ? promoProducts : products.slice(0, 8));

  const visible = available.filter(p =>
    (shirtType === 'all' || p.type === shirtType) && (genderFilter === 'all' || p.gender === genderFilter)
  ).sort(seasonFirst);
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

        <div className="mb-5 flex flex-wrap items-end gap-4">
          <ReadyDeliverySwitch checked={readyOnly} onChange={setReadyOnly} />
          <ShirtTypeFilter value={shirtType} onChange={setShirtType} />
          <GenderFilter value={genderFilter} onChange={setGenderFilter} />
        </div>
        {status === 'loading' && <p role="status">Carregando camisas…</p>}
        {status === 'error' && <p role="alert">Não foi possível consultar a disponibilidade.</p>}
        {status === 'ready' && !visible.length && (
          <p role="status" className="text-neutral-300">{genderFilter !== 'all' || shirtType !== 'all' ? 'Nenhuma camisa encontrada com esses filtros.' : readyOnly ? 'Nenhuma camisa à pronta entrega nesta categoria.' : 'Nenhuma camisa disponível no momento.'}</p>
        )}
        <CatalogGrid key={JSON.stringify([readyOnly, genderFilter, shirtType])} items={visible} />
      </div>
    </div>
  );
}
