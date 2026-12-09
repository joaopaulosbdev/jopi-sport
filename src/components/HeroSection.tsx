'use client';
import CatalogPhoto from '@/components/CatalogPhoto';
import { openEncomenda } from '@/lib/encomenda';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { productUrl } from '@/utils/productUrl';
import { useStore } from '@/contexts/StoreContext';
import BrandLogo from '@/components/BrandLogo';
import { 
  Trophy, 
  MessageCircle, 
  Truck, 
  ShieldCheck, 
  CreditCard,
  QrCode,
  ArrowRight,
  Zap
} from 'lucide-react';


export default function HeroSection({trending}: {trending: React.ReactNode}) {
  const { storeConfig, products, stock } = useStore();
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

        <div className="relative max-w-7xl mx-auto px-4 lg:px-12 py-12 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column: Headlines & Call to Actions */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              

              <div className="space-y-2">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-white leading-none font-headline-lg">
                  {storeConfig.heroTitle.split('\n').map((line, index) => (
                    <span key={index} className={index ? 'block text-[#FFD900]' : 'block'}>{line}</span>
                  ))}
                </h1>
                <p className="text-sm sm:text-base text-[#c6c9ac] max-w-xl mx-auto lg:mx-0 font-body-md pt-2">
                  {storeConfig.heroDescription}
                </p>
              </div>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Link
                  href="/lancamentos"
                  className="w-full sm:w-auto flex items-center justify-center gap-3 bg-[#FFD900] hover:bg-white text-[#121415] hover:text-black font-black uppercase text-sm tracking-wider px-8 py-3.5 transition-all shadow-[0_0_25px_rgba(255,217,0,0.35)]"
                >
                  <Zap size={18} className="fill-[#121415]" />
                  <span>Lançamentos</span>
                  <ArrowRight size={16} />
                </Link>

                <Link
                  href="#camisas"
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#1e2021] hover:bg-[#282a2c] text-white hover:text-[#FFD900] border border-[#333537] font-bold uppercase text-sm tracking-wider px-6 py-3.5 transition-colors"
                >
                  <Trophy size={16} />
                  <span>Ver Catálogo</span>
                </Link>

                <button
                  onClick={handleWhatsAppContact}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-transparent text-[#c6c9ac] hover:text-[#FFD900] font-bold text-xs uppercase tracking-wider py-2 transition-colors"
                >
                  <MessageCircle size={15} className="text-[#FFD900]" />
                  <span>Encomendar uma camisa</span>
                </button>
              </div>

              {/* Quick Trust Highlights */}
              <div className="grid grid-cols-3 gap-2 pt-6 border-t border-[#333537]/50 max-w-lg mx-auto lg:mx-0">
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
            {destaque && <div className="lg:col-span-5 relative flex min-w-0 justify-center">
              <Link key={destaque.id} href={productUrl(destaque.id)} aria-label={`Ver ${destaque.name}`}
                className="featured-slide group relative block w-full max-w-md bg-[#1e2021] border border-[#333537] p-4 shadow-2xl hover:border-[#FFD900] focus-visible:outline-2 focus-visible:outline-[#FFD900]">
                
                {/* Glow badge with Jopi Icon */}
                <div className="absolute -top-3 -right-3 bg-[#FFD900] text-[#121415] text-[10px] font-black uppercase tracking-widest px-3 py-1 shadow-[0_0_15px_rgba(255,217,0,0.5)] flex items-center gap-1.5">
                  <BrandLogo variant="icon" className="w-3.5 h-3.5 object-cover" />
                  <span>DESTAQUE</span>
                </div>

                <div className="relative aspect-[4/5] overflow-hidden bg-[#0c0e10] border border-[#333537]/60 group">
                  <CatalogPhoto
                    src={destaque.images[0] || undefined}
                    alt={destaque.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
                  />
                  
                  {/* Overlay Vignette */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e10] via-transparent to-transparent opacity-80" />

                  {/* Jersey Info Floating Bar */}
                  <div className="absolute bottom-4 left-4 right-4 bg-[#121415]/95 border border-[#333537] p-3 grid grid-cols-[minmax(0,1fr)_max-content] items-center gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-[#FFD900] uppercase font-bold tracking-wider">
                        {destaque.version === 'jogador' ? 'Versão jogador' : 'Versão torcedor'}
                      </div>
                      <div className="text-white text-sm font-bold uppercase leading-tight line-clamp-2 break-words">
                        {destaque.name}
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
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FFD900]" />
                    {destaque.isReadyDelivery ? (destaque.inStock && stock[destaque.id] > 0 ? 'Pronta entrega' : 'Fora de estoque') : 'Sob encomenda'}
                  </span>
                  <span>Ver camisa <ArrowRight aria-hidden size={13} className="inline" /></span>
                </div>

              </Link>
            </div>}

          </div>
        </div>

        {trending}
      </section>

      {/* Trust Badges Bar */}
      <section className="bg-[#1e2021] border-b border-[#333537] py-6 px-4 lg:px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center shrink-0">
              <Truck size={20} />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-white tracking-wider">Frete Grátis</div>
              <div className="text-[11px] text-[#c6c9ac]">A partir de 4 camisas</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-white tracking-wider">Compra Segura</div>

            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center shrink-0">
              <MessageCircle size={20} />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-white tracking-wider">Encomendas</div>
              <div className="text-[11px] text-[#c6c9ac]">Pelo WhatsApp</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center shrink-0">
              <QrCode size={20} />
            </div>
            <div className="text-xs font-bold uppercase text-white tracking-wider">Pix</div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center shrink-0">
              <CreditCard size={20} />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-white tracking-wider">Cartão</div>
              <div className="text-[11px] text-[#c6c9ac]">Até 3x sem juros</div>
            </div>
          </div>

        </div>
      </section>
    </div>
  );
}
