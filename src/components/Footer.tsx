'use client';
import { openEncomenda } from '@/lib/encomenda';

import Image from 'next/image';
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
  const { storeConfig, isAdmin } = useStore();

  const instagram = storeConfig.instagram?.trim() || '';
  const instagramMatch = instagram.match(/^(?:https?:\/\/(?:www\.)?instagram\.com\/)?@?([a-zA-Z0-9._]{1,30})\/?$/i);
  const instagramUrl = instagramMatch ? 'https://www.instagram.com/' + instagramMatch[1] + '/' : undefined;

  const handleWhatsAppContact = () => openEncomenda(storeConfig.whatsappNumber);

  return (
    <footer className="bg-[#0c0e10] text-[#e2e2e4] border-t border-[#333537]">
      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 lg:px-12 py-8 md:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          
          {/* Brand Info */}
          <div className="space-y-4">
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
                className="cursor-pointer flex items-center gap-2 bg-[#1e2021] border border-[#333537] hover:border-[#FFD900] text-[#FFD900] px-4 py-2 text-xs font-mono font-bold uppercase transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12.04 2a9.91 9.91 0 0 0-8.44 15.1L2.2 22l5.05-1.32A9.91 9.91 0 1 0 12.04 2Zm0 18.12a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .79.8-2.92-.2-.3a8.2 8.2 0 1 1 6.88 3.75Zm4.5-6.13c-.25-.13-1.46-.72-1.69-.8-.22-.08-.39-.13-.55.12-.16.24-.63.8-.78.96-.14.16-.29.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.15-.25-.02-.38.1-.5.1-.12.25-.29.37-.43.12-.14.16-.25.24-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.3-.23.25-.86.84-.86 2.04s.88 2.36 1 2.52c.12.17 1.72 2.63 4.18 3.69.58.25 1.03.4 1.39.5.58.19 1.11.16 1.53.1.47-.06 1.46-.6 1.66-1.18.2-.58.2-1.08.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>
                <span>{storeConfig.whatsappNumber}</span>
              </button>
              {instagramUrl && <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram da Jopi Sport" className="flex items-center gap-2 bg-[#1e2021] border border-[#333537] hover:border-[#FFD900] text-[#FFD900] px-4 py-2 text-xs font-mono font-bold transition-colors"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg><span>@{instagramMatch?.[1]}</span></a>}
            </div>
          </div>

          <div>
            <h4 className="font-headline-sm text-xs uppercase tracking-wider text-[#FFD900] mb-4 pb-1 border-b border-[#333537] inline-block font-bold">Pagamento</h4>
            <div className="flex flex-wrap items-center gap-2 max-[350px]:[&_img]:h-7">
              <Image unoptimized src="/bandeiras/pix.svg" alt="Pix" title="Pix" width={68} height={24} className="h-8 w-auto rounded bg-white p-1" />
              {Object.entries({visa:'Visa',mastercard:'Mastercard',elo:'Elo',amex:'American Express'}).map(([file,name]) =>
                <Image key={file} unoptimized src={'/bandeiras/'+file+'.svg'} alt={name} title={name} width={46} height={32} className="h-8 w-auto" />)}
            </div>
            <p className="mt-3 text-xs text-[#c6c9ac]">Crédito em até 12x · Até 3x sem juros</p>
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
        <div className="border-t border-[#333537]/60 mt-6 pt-5 md:mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#c6c9ac]">
          <div>
            © {new Date().getFullYear()} JOPI SPORT SHOP. Todos os direitos reservados.
          </div>
          <nav aria-label="Informações legais" className="flex flex-wrap gap-x-5 gap-y-3">
            <Link className="hover:text-[#FFD900] underline underline-offset-4" href="/termos/">Termos de Serviço</Link>
            <Link className="hover:text-[#FFD900] underline underline-offset-4" href="/privacidade/">Política de Privacidade</Link>
            <button type="button" className="cursor-pointer underline hover:text-[#FFD900]" onClick={()=>window.dispatchEvent(new Event('jopi-cookies'))}>Preferências de cookies</button>
          </nav>
        </div>

      </div>
    </footer>
  );
}
