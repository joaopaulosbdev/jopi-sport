'use client';
import { productTitle } from '@/lib/productTitle';
import { AvailabilityBadge, VersionBadge } from '@/components/ProductBadges';
import CatalogPhoto from '@/components/CatalogPhoto';
import { openEncomenda } from '@/lib/encomenda';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { productUrl } from '@/utils/productUrl';
import { useStore } from '@/contexts/StoreContext';
import BrandLogo from '@/components/BrandLogo';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { ArrowRight, Zap } from 'lucide-react';


export default function HeroSection() {
  const { storeConfig, configReady, products, stock, catalogStatus } = useStore();
  const destaques = useMemo(() => products.filter(product => product.featured)
    .sort((a, b) => (b.featuredAt || b.createdAt || '').localeCompare(a.featuredAt || a.createdAt || '')), [products]);
  const [index, setIndex] = useState(0);
  const key = destaques.map(product => product.id).join('|');
  useEffect(() => {
    if (destaques.length < 2) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % destaques.length), 4000);
    return () => window.clearInterval(timer);
  }, [key, destaques.length]);
  const destaque = destaques[index % destaques.length];

  const handleWhatsAppContact = () => openEncomenda(storeConfig.whatsappNumber);

  return (
    <div className="w-full">
      {/* Athletic Hero Banner */}
      <section className="relative bg-[#121415] text-white overflow-hidden border-b border-[#333537]/80">
        
        {/* Subtle Floor Gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1e2021]/60 via-[#121415] to-[#0c0e10] pointer-events-none" />
        
        {/* Diagonal high-contrast grid lines */}
        <div 
          className="absolute inset-0 opacity-5 pointer-events-none"
          style={{
            backgroundImage: 'repeating-linear-gradient(45deg, #FFD900 0, #FFD900 1px, transparent 0, transparent 40px)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 lg:px-12 py-8 md:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            
            {/* Left Column: Headlines & Call to Actions */}
            <div className="lg:col-span-7 space-y-5 md:space-y-6 text-center lg:text-left">
              

              {configReady ? <div className="space-y-2">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-white leading-none font-headline-lg">
                  {storeConfig.heroTitle.split('\n').map((line, index) => (
                    <span key={index} className={index ? 'block text-[#FFD900]' : 'block'}>{line}</span>
                  ))}
                </h1>
                <p className="text-sm sm:text-base text-[#c6c9ac] max-w-xl mx-auto lg:mx-0 font-body-md pt-2">
                  {storeConfig.heroDescription}
                </p>
              </div> : (
                <div role="status" aria-label="Carregando destaque" className="space-y-2 motion-safe:animate-pulse">
                  <div className="h-[22px] sm:h-12 lg:h-[60px] w-3/4 mx-auto lg:mx-0 bg-white/10" />
                  <div className="h-[22px] sm:h-12 lg:h-[60px] w-5/6 mx-auto lg:mx-0 bg-white/10" />
                  <div className="h-12 max-w-xl mx-auto lg:mx-0 bg-white/5" />
                </div>
              )}

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link
                  href="/lancamentos"
                  className="w-full sm:w-auto flex items-center justify-center gap-3 bg-[#FFD900] hover:bg-white text-[#121415] hover:text-black font-black uppercase text-sm tracking-wider px-8 py-3.5 transition-all shadow-[0_0_25px_rgba(255,217,0,0.35)]"
                >
                  <Zap size={18} className="fill-[#121415]" />
                  <span>Lançamentos</span>
                  <ArrowRight size={16} />
                </Link>

                <button
                  type="button"
                  onClick={handleWhatsAppContact}
                  className="cursor-pointer w-full sm:w-auto flex items-center justify-center gap-2 bg-[#1e2021] hover:bg-[#282a2c] text-white hover:text-[#FFD900] border border-[#333537] font-bold uppercase text-xs sm:text-sm tracking-wide px-3 sm:px-5 py-3.5 transition-colors"
                >
                  <WhatsAppIcon size={20} className="shrink-0 text-[#FFD900]" />
                  <span>Encomendar pelo WhatsApp</span>
                </button>
              </div>

              {/* Quick Trust Highlights */}
              <div className="grid grid-cols-3 gap-2 pt-4 md:pt-6 border-t border-[#333537]/50 max-w-lg mx-auto lg:mx-0">
                <div className="flex flex-col text-left">
                  <span className="text-[#FFD900] font-headline-sm font-black text-xl">100%</span>
                  <span className="text-[10px] text-[#c6c9ac] uppercase font-bold tracking-wider">Qualidade Premium</span>
                </div>
                <div className="flex flex-col text-left border-l border-[#333537]/60 pl-3">
                  <span className="text-[#FFD900] font-headline-sm font-black text-xl">PIX</span>
                  <span className="text-[10px] text-[#c6c9ac] uppercase font-bold tracking-wider">5% Desconto</span>
                </div>
                <div className="flex flex-col text-left border-l border-[#333537]/60 pl-3">
                  <span className="text-[#FFD900] font-headline-sm font-black text-xl">Até 3x</span>
                  <span className="text-[10px] text-[#c6c9ac] uppercase font-bold tracking-wider">Sem juros no cartão</span>
                </div>
              </div>

            </div>

            {/* Right Column: Hero Visual Showcase */}
            {!destaque && catalogStatus === 'loading' && (
              <div aria-hidden className="flex min-w-0 justify-center lg:col-span-5">
                <div className="w-full max-w-md border border-[#333537] bg-[#1e2021] p-4">
                  <div className="aspect-[4/5] bg-[#0c0e10]" />
                  <div className="h-8" />
                </div>
              </div>
            )}
            {destaque && <div className="lg:col-span-5 relative flex min-w-0 justify-center">
              <Link key={destaque.id} href={productUrl(destaque.id)} aria-label={`Ver ${productTitle(destaque)}`}
                className="featured-slide group relative block w-full max-w-md bg-[#1e2021] border border-[#333537] p-4 shadow-2xl hover:border-[#FFD900] focus-visible:outline-2 focus-visible:outline-[#FFD900]">
                
                {/* Glow badge with Jopi Icon */}
                <div className="absolute -top-3 -right-3 bg-[#FFD900] text-[#121415] text-[10px] font-black uppercase tracking-widest px-3 py-1 shadow-[0_0_15px_rgba(255,217,0,0.5)] flex items-center gap-1.5">
                  <BrandLogo variant="icon" className="w-3.5 h-3.5 object-cover" />
                  <span>DESTAQUE</span>
                </div>

                <div className="relative aspect-[4/5] overflow-hidden bg-[#0c0e10] border border-[#333537]/60 group">
                  <CatalogPhoto
                    src={destaque.images[0] || undefined}
                    alt={productTitle(destaque)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
                  />
                  
                  {/* Overlay Vignette */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e10] via-transparent to-transparent opacity-80" />

                  <div className="absolute top-3 left-3"><VersionBadge version={destaque.version} /></div>
                  <div className="absolute bottom-4 left-4 right-4 bg-[#121415]/95 border border-[#333537] p-3 grid grid-cols-[minmax(0,1fr)_max-content] items-center gap-2">
                    <div className="min-w-0">

                      <div className="text-white text-sm font-bold uppercase leading-tight line-clamp-2 break-words">
                        {productTitle(destaque)}
                      </div>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      {destaque.originalPrice && destaque.originalPrice > destaque.price ? <div className="text-[#c6c9ac] line-through text-[10px]">{destaque.originalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div> : null}
                      <div className="text-[#FFD900] font-bold text-2xl leading-tight tabular-nums">{destaque.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                    </div>
                  </div>
                </div>

                {/* Sub-bar stats */}
                <div className="flex items-center justify-between text-[11px] text-[#c6c9ac] font-bold uppercase tracking-wider pt-3">
                  <AvailabilityBadge product={destaque} quantity={stock[destaque.id]} />
                  <span>Ver camisa <ArrowRight aria-hidden size={13} className="inline" /></span>
                </div>

              </Link>
            </div>}

          </div>
        </div>

      </section>
    </div>
  );
}
