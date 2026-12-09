'use client';
import { recordFilter } from '@/lib/filterUsage';
import { filterId } from '@/lib/catalogFilters';
import { openEncomenda } from '@/lib/encomenda';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/contexts/StoreContext';
import BrandLogo from '@/components/BrandLogo';
import { 
  ShieldCheck,
  Lock,
  Truck
} from 'lucide-react';

export default function Footer() {
  const { storeConfig, categories, isAdmin } = useStore();

  const championships = categories.filter((c) => c.type === 'championship');
  const nationalTeams = categories.filter((c) => c.type === 'national');

  const instagram = storeConfig.instagram?.trim() || '';
  const instagramMatch = instagram.match(/^(?:https?:\/\/(?:www\.)?instagram\.com\/)?@?([a-zA-Z0-9._]{1,30})\/?$/i);
  const instagramUrl = instagramMatch ? 'https://www.instagram.com/' + instagramMatch[1] + '/' : undefined;

  const handleWhatsAppContact = () => openEncomenda(storeConfig.whatsappNumber);

  return (
    <footer className="bg-[#0c0e10] text-[#e2e2e4] border-t border-[#333537] mt-16">
      {/* Floating WhatsApp Action Button */}
      <button
        onClick={handleWhatsAppContact}
        className="fixed bottom-6 right-6 z-50 bg-[#FFD900] hover:bg-white text-[#121415] hover:text-black px-4 py-3 shadow-[0_0_25px_rgba(255,217,0,0.4)] flex items-center gap-2.5 font-black text-xs uppercase tracking-wider transition-all transform hover:scale-105 active:scale-95 group border border-[#121415]"
        aria-label="Encomendar pelo WhatsApp"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12.04 2a9.91 9.91 0 0 0-8.44 15.1L2.2 22l5.05-1.32A9.91 9.91 0 1 0 12.04 2Zm0 18.12a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .79.8-2.92-.2-.3a8.2 8.2 0 1 1 6.88 3.75Zm4.5-6.13c-.25-.13-1.46-.72-1.69-.8-.22-.08-.39-.13-.55.12-.16.24-.63.8-.78.96-.14.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.15-.25-.02-.38.1-.5.1-.12.25-.29.37-.43.12-.14.16-.25.24-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.3-.23.25-.86.84-.86 2.04s.88 2.36 1 2.52c.12.17 1.72 2.63 4.18 3.69.58.25 1.03.4 1.39.5.58.19 1.11.16 1.53.1.47-.06 1.46-.6 1.66-1.18.2-.58.2-1.08.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>
        <span className="hidden sm:inline">Encomendar pelo WhatsApp</span>
      </button>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 lg:px-12 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 overflow-hidden shrink-0 shadow-[0_0_12px_rgba(255,217,0,0.3)]">
                <BrandLogo variant="icon" className="w-full h-full object-cover" />
              </div>
              <div className="flex items-center leading-none">
                <span className="text-2xl font-black uppercase text-white font-headline-sm">
                  JOPI
                </span>
                <span className="text-2xl font-black uppercase text-[#FFD900] ml-1.5 font-headline-sm">
                  SPORT SHOP
                </span>
              </div>
            </Link>

            <p className="text-[#c6c9ac] text-xs sm:text-sm leading-relaxed whitespace-pre-line max-w-sm">
              {storeConfig.footerDescription}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={handleWhatsAppContact}
                className="flex items-center gap-2 bg-[#1e2021] border border-[#333537] hover:border-[#FFD900] text-[#FFD900] px-4 py-2 text-xs font-mono font-bold uppercase transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12.04 2a9.91 9.91 0 0 0-8.44 15.1L2.2 22l5.05-1.32A9.91 9.91 0 1 0 12.04 2Zm0 18.12a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .79.8-2.92-.2-.3a8.2 8.2 0 1 1 6.88 3.75Zm4.5-6.13c-.25-.13-1.46-.72-1.69-.8-.22-.08-.39-.13-.55.12-.16.24-.63.8-.78.96-.14.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.15-.25-.02-.38.1-.5.1-.12.25-.29.37-.43.12-.14.16-.25.24-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.3-.23.25-.86.84-.86 2.04s.88 2.36 1 2.52c.12.17 1.72 2.63 4.18 3.69.58.25 1.03.4 1.39.5.58.19 1.11.16 1.53.1.47-.06 1.46-.6 1.66-1.18.2-.58.2-1.08.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>
                <span>{storeConfig.whatsappNumber}</span>
              </button>
              {instagramUrl && <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram da Jopi Sport" className="flex items-center gap-2 bg-[#1e2021] border border-[#333537] hover:border-[#FFD900] text-[#FFD900] px-4 py-2 text-xs font-mono font-bold transition-colors"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg><span>@{instagramMatch?.[1]}</span></a>}
            </div>
          </div>

          {/* Campeonatos */}
          <div>
            <h4 className="font-headline-sm text-xs uppercase tracking-wider text-[#FFD900] mb-4 pb-1 border-b border-[#333537] inline-block font-bold">
              CAMPEONATOS
            </h4>
            <ul className="space-y-2 text-xs text-[#c6c9ac]">
              {championships.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link href={`/campeonatos/${c.slug}`} onClick={() => recordFilter(filterId('category', c.slug))} className="hover:text-[#FFD900] transition-colors flex items-center gap-1.5">
                    <span>›</span>
                    <span>{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Seleções */}
          <div>
            <h4 className="font-headline-sm text-xs uppercase tracking-wider text-[#FFD900] mb-4 pb-1 border-b border-[#333537] inline-block font-bold">
              SELEÇÕES
            </h4>
            <ul className="space-y-2 text-xs text-[#c6c9ac]">
              {nationalTeams.slice(0, 6).map((n) => (
                <li key={n.id}>
                  <Link href={`/selecoes/${n.slug}`} onClick={() => recordFilter(filterId('category', n.slug))} className="hover:text-[#FFD900] transition-colors flex items-center gap-1.5">
                    <span>›</span>
                    <span>{n.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Atendimento & Segurança */}
          <div>
            <h4 className="font-headline-sm text-xs uppercase tracking-wider text-[#FFD900] mb-4 pb-1 border-b border-[#333537] inline-block font-bold">
              ATENDIMENTO
            </h4>
            <div className="space-y-3 text-xs text-[#c6c9ac]">
              <div className="flex items-center gap-2">
                <Truck size={14} className="text-[#FFD900]" />
                <span>Envio para todo o Brasil</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-[#FFD900]" />
                <span>Garantia de Entrega</span>
              </div>
              <div className="pt-2">
                <Link 
                  href="/admin" 
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#c6c9ac]/70 hover:text-[#FFD900] transition-colors"
                >
                  <Lock size={11} />
                  <span>{isAdmin ? 'Painel Admin' : 'Acesso Lojista'}</span>
                </Link>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom copyright & badges */}
        <div className="border-t border-[#333537]/60 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#c6c9ac]">
          <div>
            © {new Date().getFullYear()} JOPI SPORT SHOP. Todos os direitos reservados.
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="bg-[#1e2021] border border-[#333537] px-2 py-0.5 text-white">PIX</span>
            <span className="bg-[#1e2021] border border-[#333537] px-2 py-0.5 text-white">CARTÃO 3X</span>
            <span className="bg-[#1e2021] border border-[#333537] px-2 py-0.5 text-[#FFD900]">SSL 256-BIT</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
