'use client';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { championshipUrl } from '@/utils/championshipUrl';
import { getAssetUrl } from '@/utils/basePath';
import { openEncomenda } from '@/lib/encomenda';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getFirestore, onSnapshot } from 'firebase/firestore';
import { getCustomerAuth } from '@/lib/customerAuth';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/contexts/StoreContext';
import BrandLogo from '@/components/BrandLogo';
import { 
  ShoppingBag,
  UserRound,
  Search, 
  Menu, 
  X, 
  ChevronDown,
  } from 'lucide-react';

export default function Header() {
  const { storeConfig, cartCount, cartTotal, searchQuery, setSearchQuery, categories } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [championshipsDropdown, setChampionshipsDropdown] = useState(false);
  const [nationalDropdown, setNationalDropdown] = useState(false);
  const pathname = usePathname();
  const [account, setAccount] = useState<{ name: string } | null | undefined>(undefined);

  useEffect(() => {
    const auth = getCustomerAuth();
    if (!auth) { setAccount(null); return; }
    let stopProfile: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(auth, user => {
      stopProfile?.();
      if (!user) { setAccount(null); return; }
      const fallback = user.displayName?.trim().split(/\s+/)[0] || '';
      setAccount({ name: fallback });
      stopProfile = onSnapshot(doc(getFirestore(auth.app), 'customers', user.uid), snapshot => {
        if (auth.currentUser?.uid !== user.uid) return;
        setAccount({ name: snapshot.data()?.firstName?.trim() || fallback });
      }, () => {});
    });
    return () => { stopAuth(); stopProfile?.(); };
  }, []);

  const championships = categories.filter((c) => c.type === 'championship');
  const nationalTeams = categories.filter((c) => c.type === 'national');

  const handleWhatsAppContact = () => openEncomenda(storeConfig.whatsappNumber);

  return (
    <header className="sticky top-0 shrink-0 w-full z-50 bg-[#121415]/95 backdrop-blur-xl border-b border-[#333537]/60 shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
      {storeConfig.bannerText && (
        <div className="overflow-hidden bg-[#0c0e10] py-1.5 border-b border-[#333537]/40 text-[11px] font-bold uppercase tracking-wider text-[#FFD900]">
          <span className="sr-only motion-reduce:not-sr-only motion-reduce:block motion-reduce:px-3 motion-reduce:text-center">{storeConfig.bannerText}</span>
          <div aria-hidden="true" className="flex motion-reduce:hidden">
            {[0, 1].map(group => (
              <div key={group} className="announcement-run flex min-w-full shrink-0 justify-around whitespace-nowrap">
                {[0, 1, 2].map(copy => <span key={copy} className="px-6">{storeConfig.bannerText}</span>)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Bar */}
      <div className="max-w-7xl mx-auto px-4 lg:px-12 h-16 md:h-20 flex items-center justify-between gap-1 sm:gap-4">
        
        {/* Brand Logo - Official Jopi Sport Shop */}
        <Link href="/" aria-label="Jopi Sport Shop" className="flex items-center gap-1.5 sm:gap-3 shrink-0 group">
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 overflow-hidden shrink-0 shadow-[0_0_15px_rgba(255,217,0,0.3)] group-hover:scale-105 transition-transform">
            <BrandLogo variant="icon" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center leading-none">
              <span className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white font-headline-sm">
                JOPI
              </span>
              <span className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#FFD900] ml-1.5 font-headline-sm max-[440px]:hidden">
                SPORT SHOP
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 max-[440px]:hidden">
              <span className="h-0.5 w-3 bg-[#FFD900]" />
              <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-[#c6c9ac]">
                A LOJA DO TORCEDOR
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden xl:flex items-center gap-5 text-xs font-bold uppercase tracking-wider text-[#c6c9ac]">
          <Link 
            href="/" 
            className={`transition-colors py-1 ${pathname === '/' ? 'text-[#FFD900] border-b-2 border-[#FFD900]' : 'hover:text-white'}`}
          >
            Início
          </Link>
          <Link 
            href="/lancamentos" 
            className={`transition-colors py-1 flex items-center gap-1 ${pathname === '/lancamentos' ? 'text-[#FFD900] border-b-2 border-[#FFD900]' : 'hover:text-white'}`}
          >

            Lançamentos
          </Link>

          {/* Campeonatos / Clubes Dropdown */}
          <div 
            className="relative"
            onMouseEnter={() => setChampionshipsDropdown(true)}
            onMouseLeave={() => setChampionshipsDropdown(false)}
          >
            <Link 
              href="/campeonatos"
              className={`flex items-center gap-1 py-1 transition-colors ${pathname.startsWith('/campeonatos') ? 'text-[#FFD900] border-b-2 border-[#FFD900]' : 'hover:text-white'}`}
            >
              <span>Clubes</span>
              <ChevronDown size={12} className={`transition-transform duration-200 ${championshipsDropdown ? 'rotate-180 text-[#FFD900]' : ''}`} />
            </Link>

            {championshipsDropdown && (
              <div className="absolute top-full left-0 w-64 bg-[#1e2021] border border-[#333537] p-2 shadow-2xl z-50">
                <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-[#FFD900] tracking-widest border-b border-[#333537]/60">
                  Ligas e Torneios
                </div>
                <div className="py-1">
                  {championships.map((cat) => (
                    <Link
                      key={cat.id}
                      href={championshipUrl(cat.slug)}
                      className="flex items-center justify-between px-3 py-2 text-xs text-[#e2e2e4] hover:bg-[#282a2c] hover:text-[#FFD900] transition-colors"
                    >
                      <span>{cat.name}</span>
                      <span className="text-[10px] text-[#c6c9ac]">➔</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Seleções Dropdown */}
          <div 
            className="relative"
            onMouseEnter={() => setNationalDropdown(true)}
            onMouseLeave={() => setNationalDropdown(false)}
          >
            <Link 
              href="/selecoes"
              className={`flex items-center gap-1 py-1 transition-colors ${pathname.startsWith('/selecoes') ? 'text-[#FFD900] border-b-2 border-[#FFD900]' : 'hover:text-white'}`}
            >

              <span>Seleções</span>
              <ChevronDown size={12} className={`transition-transform duration-200 ${nationalDropdown ? 'rotate-180 text-[#FFD900]' : ''}`} />
            </Link>

            {nationalDropdown && (
              <div className="absolute top-full left-0 w-64 bg-[#1e2021] border border-[#333537] p-2 shadow-2xl z-50">
                <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-[#FFD900] tracking-widest border-b border-[#333537]/60">
                  Seleções Mundiais
                </div>
                <div className="py-1 max-h-80 overflow-y-auto">
                  {nationalTeams.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/selecoes/${cat.slug}`}
                      className="flex items-center justify-between px-3 py-2 text-xs text-[#e2e2e4] hover:bg-[#282a2c] hover:text-[#FFD900] transition-colors"
                    >
                      <span>{cat.name}</span>
                      <span className="text-[10px] text-[#c6c9ac]">➔</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link 
            href="/promocoes" 
            className={`transition-colors py-1 flex items-center gap-1 ${pathname === '/promocoes' ? 'text-[#FFD900] border-b-2 border-[#FFD900]' : 'hover:text-white'}`}
          >

            Ofertas
          </Link>
        </nav>

        {/* Central Search Bar */}
        <div className="hidden md:flex flex-1 max-w-xs xl:max-w-sm relative">
          <div className="w-full flex items-center bg-[#1e2021] border border-[#333537] focus-within:border-[#FFD900] transition-all px-3 py-1.5">
            <Search size={16} className="text-[#c6c9ac] mr-2 shrink-0" />
            <input
              type="text"
              placeholder="Buscar manto, clube..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-xs text-white placeholder-[#c6c9ac]/60 focus:outline-none"
            />
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery('')}
                className="text-[10px] font-bold text-[#c6c9ac] hover:text-[#FFD900] ml-1"
              >
                ✕
              </button>
            ) : (
              <span className="text-[10px] font-mono bg-[#282a2c] px-1.5 py-0.5 text-[#c6c9ac] border border-[#333537]">
                ⌘K
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons: Cart & Mobile Menu */}
        <div className="flex items-center gap-1 sm:gap-3">
          <Link href="/conta/" className="flex shrink-0 items-center gap-1.5 p-1 text-white hover:text-[#FFD900] sm:gap-2 sm:p-2">
            <UserRound aria-hidden="true" size={24} className="shrink-0 rounded-full border border-current p-0.5" />
            <span className="flex flex-col text-left leading-tight">
              <span className="max-w-28 truncate text-xs font-bold sm:text-sm">
                {account?.name ? `Olá, ${account.name}` : account === undefined ? 'Minha conta' : 'Olá,'}
              </span>
              {account !== undefined && <span className="text-[11px] text-neutral-300">{account ? 'Minha conta' : 'Entre ou Cadastre-se'}</span>}
            </span>
          </Link>
          {/* Cart Button */}
          <Link
            href="/carrinho"
            className="cursor-pointer relative flex items-center gap-2.5 bg-[#FFD900] text-[#121415] hover:bg-white hover:text-black font-bold uppercase tracking-wider px-2 sm:px-4 py-2.5 transition-all shadow-[0_0_15px_rgba(255,217,0,0.3)]"
          >
            <ShoppingBag size={18} className="stroke-[2.5]" />
            <span className="hidden sm:inline text-xs font-black">Sacola</span>
            <span className="bg-[#121415] text-[#FFD900] text-[11px] font-black px-1.5 py-0.5 min-w-[20px] text-center">
              {cartCount}
            </span>
          </Link>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 text-white bg-[#1e2021] border border-[#333537] hover:border-[#FFD900] transition-colors"
            aria-label={mobileMenuOpen ? 'Fechar Menu' : 'Abrir Menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-3">
        <div className="w-full flex items-center bg-[#1e2021] border border-[#333537] focus-within:border-[#FFD900] px-3 py-2">
          <Search size={16} className="text-[#c6c9ac] mr-2" />
          <input
            type="text"
            placeholder="Buscar manto, clube ou seleção..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent text-xs text-white placeholder-[#c6c9ac]/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs font-bold text-[#c6c9ac] hover:text-white"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div id="mobile-navigation" className="xl:hidden max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain bg-[#121415] border-b border-[#333537] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-bold uppercase tracking-wider">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 bg-[#1e2021] border border-[#333537] text-white hover:text-[#FFD900]"
            >
              Início
            </Link>
            <Link
              href="/lancamentos"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 bg-[#1e2021] border border-[#333537] text-white hover:text-[#FFD900]"
            >
              Lançamentos
            </Link>
            <Link
              href="/campeonatos"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 bg-[#1e2021] border border-[#333537] text-white hover:text-[#FFD900]"
            >
              Clubes & Ligas
            </Link>
            <a
              href={getAssetUrl('/selecoes/')}
              onClick={() => { setSearchQuery(''); setMobileMenuOpen(false); }}
              className="flex min-h-12 touch-manipulation items-center justify-between px-3 py-2 bg-[#1e2021] border border-[#333537] text-white active:text-[#FFD900]"
            >
              Seleções Nacionais
              <ChevronDown aria-hidden size={16} className="-rotate-90 text-[#FFD900]" />
            </a>
            <Link
              href="/promocoes"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 bg-[#1e2021] border border-[#333537] text-[#ffb4ab] hover:text-[#FFD900]"
            >
              Ofertas Relâmpago
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleWhatsAppContact();
              }}
              className="cursor-pointer w-full text-left px-3 py-2 bg-[#FFD900] text-[#121415] font-black uppercase flex items-center justify-between"
            >
              <span>Encomendar pelo WhatsApp</span>
              <WhatsAppIcon size={16} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
