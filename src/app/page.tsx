'use client';
import GenderFilter from '@/components/GenderFilter';
import { productTitle, type GenderFilterValue } from '@/lib/productTitle';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { openEncomenda, pedidoPersonalizadoUrl } from '@/lib/encomenda';

import React, { useState } from 'react';
import LeagueStrip from '@/components/LeagueStrip';
import { categoryFilters, productFilters, generalFilters } from '@/lib/catalogFilters';
import HeroSection from '@/components/HeroSection';
import ProductCard from '@/components/ProductCard';
import { useStore } from '@/contexts/StoreContext';
import { ChevronDown, ChevronLeft, ChevronRight, FilterX, Search } from 'lucide-react';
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
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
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

function ShirtShelf({ id, title, subtitle, items, children }: {
  id: string; title: string; subtitle: string; items: Product[]; children?: React.ReactNode;
}) {
  const latest = [...items].sort(seasonFirst).slice(0, 8);
  const track = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const active = Math.min(position, latest.length - 1);

  function updatePosition(row: HTMLDivElement) {
    if (row.children.length < 2 || row.scrollWidth <= row.clientWidth) return setPosition(0);
    const step = row.children[1].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
    if (step > 0) setPosition(Math.max(0, Math.round(row.scrollLeft / step)));
  }

  function moveTo(index: number) {
    const row = track.current;
    const card = row?.children[index];
    if (!row || !card) return;
    row.scrollBy({ left: card.getBoundingClientRect().left - row.getBoundingClientRect().left });
  }
  return (
    <section id={id} aria-labelledby={id + '-title'} className="scroll-mt-36 max-w-7xl mx-auto px-4 lg:px-12">
      <div className="section-heading border-b border-[#333537]">
        <h2 id={id + '-title'} className="flex items-center gap-2 text-2xl sm:text-3xl font-black uppercase tracking-tight text-white font-headline-md">
          <span className="w-2.5 h-6 shrink-0 bg-[#FFD900]" />
          {title}
        </h2>
        <p className="mt-1 pl-[18px] text-xs sm:text-sm text-[#c6c9ac]">{subtitle}</p>
      </div>
      {latest.length > 0 && (
        <div ref={track} aria-label={title} role="group"
          onScroll={event => updatePosition(event.currentTarget)}
          className={`grid grid-flow-col ${latest.length === 1 ? 'auto-cols-[100%]' : 'auto-cols-[89%]'} gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:snap-start [&>*]:min-w-0 md:grid-flow-row md:grid-cols-3 md:gap-6 md:overflow-visible md:snap-none lg:grid-cols-4`}>
          {latest.map(product => <ProductCard key={product.id} product={product} />)}
        </div>
      )}
      {latest.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-1 md:hidden" role="group" aria-label={'Navegar em ' + title}>
          <button type="button" aria-label="Camisa anterior" disabled={active === 0} onClick={() => moveTo(active - 1)}
            className="grid size-11 place-items-center text-[#FFD900] disabled:opacity-30"><ChevronLeft size={19} /></button>
          {latest.map((product, index) => (
            <button key={product.id} type="button" aria-label={`Ver camisa ${index + 1} de ${latest.length}: ${productTitle(product)}`}
              aria-current={index === active ? 'true' : undefined} onClick={() => moveTo(index)}
              className="grid h-11 w-6 place-items-center">
              <span className={index === active ? 'h-1.5 w-5 rounded-full bg-[#FFD900]' : 'size-1.5 rounded-full bg-neutral-500'} />
            </button>
          ))}
          <button type="button" aria-label="Próxima camisa" disabled={active === latest.length - 1} onClick={() => moveTo(active + 1)}
            className="grid size-11 place-items-center text-[#FFD900] disabled:opacity-30"><ChevronRight size={19} /></button>
        </div>
      )}
      {children}
    </section>
  );
}

export default function Home() {
  const { products, stock, inventoryStatus, searchQuery, setSearchQuery, storeConfig, categories, catalogStatus } = useStore();
  const [genderFilter, setGenderFilter] = useState<GenderFilterValue>('all');
  const options = React.useMemo(() => [...categoryFilters(categories), ...productFilters(products), ...generalFilters], [categories, products]);
  const normalize = (value: string) => value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const searchFilter = options.find(option => normalize(option.label) === normalize(searchQuery));
  const filteredProducts = searchQuery.trim()
    ? products.filter((p) => {
        if (genderFilter !== 'all' && p.gender !== genderFilter) return false;
        if (searchFilter) return searchFilter.matches(p);
        const query = searchQuery.toLowerCase();
        return (
          productTitle(p).toLowerCase().includes(query) ||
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
      <div className="max-w-7xl mx-auto px-4 lg:px-12 page-spacing">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 section-heading border-b border-[#333537]">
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
          <GenderFilter value={genderFilter} onChange={setGenderFilter} />
          <button
            onClick={() => { setGenderFilter('all'); setSearchQuery(''); }}
            className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#121415] bg-[#FFD900] hover:bg-white px-4 py-2 transition-all shadow"
          >
            <FilterX size={15} /> Limpar busca
          </button>
        </div>

        {catalogStatus === 'loading' ? <p role="status">Carregando catálogo…</p> : catalogStatus === 'error' ?
          <p role="alert">Não foi possível carregar o catálogo.</p> : filteredProducts.length > 0 ? (
          <CatalogGrid key={searchQuery + genderFilter} items={filteredProducts} />
        ) : (
          <div className="bg-[#1e2021] border border-[#333537] p-5 sm:p-8 text-center max-w-lg mx-auto shadow-2xl">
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
                onClick={() => { setGenderFilter('all'); setSearchQuery(''); }}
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

  const ready = products.filter(p => p.isReadyDelivery && p.inStock && stock[p.id] > 0);
  const preorders = products.filter(p => !p.isReadyDelivery && p.inStock);
  const leagues = categories.filter(category => category.type === 'championship');

  return (
    <div className="space-y-8 md:space-y-12 pb-8 md:pb-12">
      <div className="space-y-6 md:space-y-10">
        <HeroSection />
        {leagues.length > 0 && <LeagueStrip leagues={leagues} />}
      </div>

      <ShirtShelf id="camisas" title="Camisas à pronta entrega"
        subtitle="Envio rápido, camisas com estoque no Brasil." items={ready}>
        {catalogStatus === 'error' || inventoryStatus === 'error' ? <p role="alert">Não foi possível consultar a disponibilidade.</p>
          : catalogStatus === 'loading' || inventoryStatus === 'loading' ? <p role="status">Carregando camisas…</p>
          : !ready.length && (
          <p className="text-sm text-[#c6c9ac]">Nenhuma camisa disponível para pronta entrega no momento.</p>
        )}
      </ShirtShelf>

      <ShirtShelf id="encomendas" title="Camisas sob encomenda"
        subtitle="Camisas importadas da China, com prazo de entrega mais longo." items={preorders}>

      {/* Pedidos de camisas fora do catálogo */}
        <div className="relative mt-6 md:mt-8 bg-[#1e2021] border border-[#FFD900]/40 p-5 md:p-8 overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#FFD900]/5 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 items-center">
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
      </ShirtShelf>

      {storeConfig.faqItems.length > 0 && (
        <section aria-labelledby="faq-title" className="mx-auto max-w-4xl px-4 lg:px-12">
          <h2 id="faq-title" className="mb-4 md:mb-6 text-center font-headline-md text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
            {storeConfig.faqTitle}
          </h2>
          <div className="divide-y divide-[#333537] border-y border-[#333537] [overflow-wrap:anywhere]">
            {storeConfig.faqItems.map(({ question, answer }, index) => (
              <details key={index} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-4 text-sm font-bold text-white hover:text-[#FFD900] focus-visible:outline-[#FFD900] group-open:text-[#FFD900] sm:text-base [&::-webkit-details-marker]:hidden">
                  {question}
                  <ChevronDown aria-hidden size={19} className="shrink-0 text-[#FFD900] motion-safe:transition-transform group-open:rotate-180" />
                </summary>
                <p className="whitespace-pre-line pb-5 pr-6 text-sm leading-relaxed text-[#c6c9ac]">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
