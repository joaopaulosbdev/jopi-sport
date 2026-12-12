'use client';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { openEncomenda, pedidoPersonalizadoUrl } from '@/lib/encomenda';

import React, { useState } from 'react';
import TrendingFilters from '@/components/TrendingFilters';
import { categoryFilters, productFilters, generalFilters } from '@/lib/catalogFilters';
import { recordFilter } from '@/lib/filterUsage';
import HeroSection from '@/components/HeroSection';
import ProductCard from '@/components/ProductCard';
import { useStore } from '@/contexts/StoreContext';
import { ChevronLeft, ChevronRight, FilterX, Search } from 'lucide-react';
import type { Product } from '@/types';

const pageSize = 12;

function seasonRank(season: string) {
  const match = season.trim().match(/^(\d{2}|\d{4})(?:\/(?:\d{2}|\d{4}))?$/);
  if (!match) return 0;
  const year = Number(match[1]) + (match[1].length === 2 ? 2000 : 0);
  return year * 2 + Number(season.includes('/'));
}

function newestFirst(a: Product, b: Product) {
  return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
}

function seasonFirst(a: Product, b: Product) {
  return seasonRank(b.season) - seasonRank(a.season) || newestFirst(a, b);
}

function CatalogGrid({ items }: { items: Product[] }) {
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
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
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

export default function Home() {
  const { products, searchQuery, setSearchQuery, storeConfig, categories, catalogStatus } = useStore();
  const [activeTab, setActiveTab] = useState('all');
  const [sortOrder, setSortOrder] = useState('default');

  const options = React.useMemo(() => [...categoryFilters(categories), ...productFilters(products), ...generalFilters], [categories, products]);
  const selected = options.find(option => option.id === activeTab);
  const normalize = (value: string) => value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const searchFilter = options.find(option => normalize(option.label) === normalize(searchQuery));
  React.useEffect(() => {
    if (!searchFilter) return;
    const timer = window.setTimeout(() => recordFilter(searchFilter.id), 700);
    return () => window.clearTimeout(timer);
  }, [searchFilter]);
  const chooseFilter = (id: string) => {
    setActiveTab(id);
    if (id !== 'all') recordFilter(id);
  };

  const filteredProducts = searchQuery.trim()
    ? products.filter((p) => {
        if (searchFilter) return searchFilter.matches(p);
        const query = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(query) ||
          p.team.toLowerCase().includes(query) ||
          p.subcategory.toLowerCase().includes(query) ||
          (p.description && p.description.toLowerCase().includes(query))
        );
      }).sort(seasonFirst)
    : [];

  const customOrderUrl = pedidoPersonalizadoUrl(storeConfig.whatsappNumber);
  const handleWhatsAppContact = () => openEncomenda(storeConfig.whatsappNumber, searchQuery || undefined);

  // If user searched for something
  if (searchQuery.trim()) {
    return (
      <div className="max-w-7xl mx-auto px-4 lg:px-12 py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 pb-4 border-b border-[#333537]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-6 bg-[#FFD900]" />
              <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white font-headline-sm">
                RESULTADOS PARA &ldquo;<span className="text-[#FFD900]">{searchQuery}</span>&rdquo;
              </h1>
            </div>
            <p className="text-xs text-[#c6c9ac] mt-1 pl-4 font-mono">
              Encontramos {filteredProducts.length} modelo(s) disponível(is)
            </p>
          </div>
          <button
            onClick={() => setSearchQuery('')}
            className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#121415] bg-[#FFD900] hover:bg-white px-4 py-2 transition-all shadow"
          >
            <FilterX size={15} /> Limpar busca
          </button>
        </div>

        {catalogStatus === 'loading' ? <p role="status">Carregando catálogo…</p> : catalogStatus === 'error' ?
          <p role="alert">Não foi possível carregar o catálogo.</p> : filteredProducts.length > 0 ? (
          <CatalogGrid key={searchQuery} items={filteredProducts} />
        ) : (
          <div className="bg-[#1e2021] border border-[#333537] p-12 text-center max-w-lg mx-auto shadow-2xl">
            <div className="w-12 h-12 bg-[#0c0e10] border border-[#333537] flex items-center justify-center mx-auto mb-3 text-[#FFD900]">
              <Search size={24} />
            </div>
            <h2 className="text-lg font-bold uppercase text-white font-headline-sm mb-1">
              Nenhum resultado encontrado
            </h2>
            <p className="text-xs text-[#c6c9ac] mb-6">
              Não encontramos nenhuma camisa com o termo &ldquo;{searchQuery}&rdquo;. Peça sob encomenda no WhatsApp!
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <button
                onClick={() => setSearchQuery('')}
                className="px-4 py-2.5 bg-[#121415] border border-[#333537] text-white hover:text-[#FFD900] text-xs font-bold uppercase tracking-wider"
              >
                Ver todos os mantos
              </button>
              <button
                onClick={handleWhatsAppContact}
                className="cursor-pointer px-4 py-2.5 bg-[#FFD900] text-[#121415] hover:bg-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <WhatsAppIcon size={15} /> Encomendar pelo WhatsApp
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const shelfProducts = selected ? products.filter(selected.matches) : [...products];
  if (sortOrder === 'price-asc') shelfProducts.sort((a, b) => a.price - b.price);
  else if (sortOrder === 'price-desc') shelfProducts.sort((a, b) => b.price - a.price);
  else shelfProducts.sort(sortOrder === 'newest' ? newestFirst : seasonFirst);

  return (
    <div className="space-y-16 pb-16">
      
      {/* 1. Hero Section */}
      <HeroSection trending={<TrendingFilters options={options} onSelect={id => {
        chooseFilter(id);
        document.getElementById('camisas')?.scrollIntoView({behavior:'smooth'});
      }} />} />

      {/* 3. Main Product Shelf with High-Tech Tab Filters */}
      <section id="camisas" className="scroll-mt-36 max-w-7xl mx-auto px-4 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-[#333537]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-6 bg-[#FFD900]" />
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white font-headline-md">
                CATÁLOGO DE CAMISAS
              </h2>
            </div>
            <p className="text-xs text-[#c6c9ac] mt-1 pl-4 font-mono">
              Mantos mais vendidos e edições especiais
            </p>
          </div>

        </div>

        <div className="mb-4 flex flex-wrap items-center gap-4">
          <label className="flex flex-wrap items-center gap-2 text-sm">Filtrar camisas
            <select value={selected?.id.startsWith('category:') ? selected.id : 'all'} onChange={e => chooseFilter(e.target.value)} className="max-w-full border border-neutral-600 bg-[#1e2021] p-2 text-white">
              <option value="all">Todas as camisas</option>
              {(['championship', 'national'] as const).map(type => (
                <optgroup key={type} label={type === 'championship' ? 'Ligas' : 'Seleções'}>
                  {categoryFilters(categories.filter(category => category.type === type)).map(option => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {selected && !selected.id.startsWith('category:') && (
            <button type="button" onClick={() => chooseFilter('all')} className="cursor-pointer text-sm text-[#FFD900]">
              {selected.label} · Limpar filtro
            </button>
          )}
        <label className="flex flex-wrap items-center gap-2 text-sm">Ordenar por
          <select value={sortOrder} onChange={e => setSortOrder(e.target.value)} className="border border-neutral-600 bg-[#1e2021] p-2 text-white">
            <option value="default">Temporada mais recente</option>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
            <option value="newest">Últimas cadastradas</option>
          </select>
        </label>
        </div>
        {catalogStatus === 'loading' && <p role="status">Carregando catálogo…</p>}
        {catalogStatus === 'error' && <p role="alert">Não foi possível carregar o catálogo.</p>}
        {/* Product Grid */}
        <CatalogGrid key={`${activeTab}:${sortOrder}`} items={shelfProducts} />
      </section>

      {/* Pedidos de camisas fora do catálogo */}
      <section className="max-w-7xl mx-auto px-4 lg:px-12">
        <div className="relative bg-[#1e2021] border border-[#FFD900]/40 p-8 md:p-12 overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#FFD900]/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <h2 className="text-3xl sm:text-4xl font-black uppercase text-white font-headline-md leading-tight">
                Não encontrou a camisa que procura?
              </h2>
              <p className="text-sm text-[#c6c9ac] max-w-xl">
                Mande pelo WhatsApp uma foto ou o nome do modelo. A gente consulta a disponibilidade, o valor e o prazo para você.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 justify-end">
              {customOrderUrl ? <a
                href={customOrderUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-[#FFD900] text-[#121415] hover:bg-white font-black uppercase text-xs tracking-wider px-6 py-4 shadow-[0_0_20px_rgba(255, 217, 0,0.3)] transition-all"
              >
                <WhatsAppIcon size={18} />
                <span>Fazer pedido personalizado</span>
              </a> : <p>Encomendas pelo WhatsApp temporariamente indisponíveis.</p>}
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
