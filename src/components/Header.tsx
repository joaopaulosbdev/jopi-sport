'use client';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { championshipUrl, nationalTeamUrl } from '@/utils/championshipUrl';
import { getAssetUrl } from '@/utils/basePath';
import { openEncomenda } from '@/lib/encomenda';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { getCustomerAuth } from '@/lib/customerAuth';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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

const mobileLinks = [
  ['/', 'Início'],
  ['/lancamentos/', 'Lançamentos'],
  ['/campeonatos/', 'Clubes & Ligas'],
  ['/selecoes/', 'Seleções Nacionais'],
  ['/promocoes/', 'Ofertas Relâmpago'],
] as const;

const mobileItem = 'flex w-full min-h-12 cursor-pointer touch-manipulation items-center justify-between gap-2 px-3 py-2 bg-[#1e2021] border border-[#333537] text-left text-xs min-[360px]:text-sm font-bold uppercase min-[390px]:tracking-wider tracking-normal text-white hover:text-[#FFD900] active:text-[#FFD900]';

export default function Header() {
  const { storeConfig, configReady, cartCount, searchQuery, setSearchQuery, categories } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();
  const [menu, setMenu] = useState<'clubs' | 'national' | null>(null);
  const championshipsDropdown = menu === 'clubs';
  const nationalDropdown = menu === 'national';
  const pathname = usePathname();
  const [account, setAccount] = useState<{ name: string } | null | undefined>(isFirebaseConfigured() ? undefined : null);

  useEffect(() => {
    const auth = getCustomerAuth();
    if (!auth) return;
    // A saudação não precisa receber os endereços, telefones ou CPFs do perfil.
    let current: AbortController | undefined;
    const refresh = () => {
      current?.abort();
      const user = auth.currentUser;
      if (!user) { setAccount(null); return; }
      current = new AbortController();
      const { signal } = current;
      const fallback = user.displayName?.trim().split(/\s+/)[0] || '';
      setAccount({ name: fallback });
      const path = 'https://firestore.googleapis.com/v1/projects/' + auth.app.options.projectId
        + '/databases/(default)/documents/customers/' + encodeURIComponent(user.uid);
      void user.getIdToken().then(token => fetch(path + '?mask.fieldPaths=firstName', {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', redirect: 'error', signal,
      })).then(async response => {
        if (!response.ok) return;
        const first = (await response.json()).fields?.firstName?.stringValue;
        if (!signal.aborted && auth.currentUser === user && typeof first === 'string') {
          setAccount({ name: first.trim() || fallback });
        }
      }).catch(() => { /* Mantém o primeiro nome do Google se a consulta falhar. */ });
    };
    const stopAuth = onAuthStateChanged(auth, refresh);
    window.addEventListener('jopi-profile-saved', refresh);
    return () => {
      current?.abort();
      stopAuth();
      window.removeEventListener('jopi-profile-saved', refresh);
    };
  }, []);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const query = searchQuery.trim();
    setSearchQuery(query);
    if (!query) return;
    setMobileMenuOpen(false);
    if (pathname !== '/') router.push('/');
    else window.scrollTo(0, 0);
  };

  const menuEvents = (name: 'clubs' | 'national'): React.HTMLAttributes<HTMLDivElement> => ({
    onMouseEnter: () => setMenu(name),
    onMouseLeave: event => {
      if (!event.currentTarget.contains(document.activeElement)) setMenu(null);
    },
    onFocus: () => setMenu(name),
    onBlur: event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null);
    },
    onClick: () => setMenu(null),
    onKeyDown: event => {
      if (event.key === 'Escape') {
        event.currentTarget.querySelector('a')?.focus();
        setMenu(null);
      }
    },
  });

  const championships = categories.filter((c) => c.type === 'championship');
  const nationalTeams = categories.filter((c) => c.type === 'national');

  const handleWhatsAppContact = () => openEncomenda(storeConfig.whatsappNumber);

  return (
    <header className="sticky top-0 shrink-0 w-full z-50 bg-[#121415]/95 backdrop-blur-xl border-b border-[#333537]/60 shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
      {!configReady ? <div aria-hidden className="h-[30px] bg-[#0c0e10]" /> : storeConfig.bannerText && (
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
      <div className="max-w-7xl mx-auto px-4 max-[380px]:px-2 lg:px-12 h-16 md:h-20 flex items-center justify-between gap-1 sm:gap-4">
        
        {/* Brand Logo - Official Jopi Sport Shop */}
        <Link href="/" onClick={() => setSearchQuery('')} aria-label="Jopi Sport Shop" className="flex items-center gap-1.5 sm:gap-3 shrink-0 group">
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 overflow-hidden shrink-0 shadow-[0_0_15px_rgba(255,217,0,0.3)] group-hover:scale-105 transition-transform">
            <BrandLogo variant="icon" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center leading-none">
              <span className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white font-headline-sm">
                JOPI
              </span>
              <span className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#FFD900] ml-1.5 font-headline-sm max-[540px]:hidden">
                SPORT SHOP
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 max-[540px]:hidden">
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
            href="/" onClick={() => setSearchQuery('')}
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
            {...menuEvents('clubs')}
          >
            <Link 
              href="/campeonatos" aria-expanded={menu === 'clubs'}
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
                <div className="py-1 max-h-[min(20rem,calc(100dvh-10rem))] overflow-y-auto overscroll-contain">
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
            {...menuEvents('national')}
          >
            <Link 
              href="/selecoes" aria-expanded={menu === 'national'}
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
                <div className="py-1 max-h-[min(20rem,calc(100dvh-10rem))] overflow-y-auto overscroll-contain">
                  {nationalTeams.map((cat) => (
                    <Link
                      key={cat.id}
                      href={nationalTeamUrl(cat.slug)}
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
          <form role="search" onSubmit={submitSearch} className="w-full min-w-0 flex items-center bg-[#1e2021] border border-[#333537] focus-within:border-[#FFD900] transition-all px-3 py-1.5">
            <button type="submit" aria-label="Pesquisar" className="shrink-0 mr-2 text-[#c6c9ac] hover:text-[#FFD900] cursor-pointer"><Search size={16} /></button>
            <input
              type="text" enterKeyHint="search" aria-label="Buscar camisas"
              placeholder="Buscar manto, clube..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-w-0 w-full bg-transparent text-xs text-white placeholder-[#c6c9ac]/60 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button" aria-label="Apagar pesquisa" onClick={() => setSearchQuery('')}
                className="text-[10px] font-bold text-[#c6c9ac] hover:text-[#FFD900] ml-1"
              >
                ✕
              </button>
            )}
          </form>
        </div>

        {/* Action Buttons: Cart & Mobile Menu */}
        <div className="flex items-center gap-1 sm:gap-3">
          <Link href="/conta/" className="flex shrink-0 items-center gap-1.5 p-1 text-white hover:text-[#FFD900] sm:gap-2 sm:p-2">
            <UserRound aria-hidden="true" size={24} className="shrink-0 rounded-full border border-current p-0.5 max-[380px]:hidden" />
            <span className="flex flex-col text-left leading-tight max-[380px]:max-w-[74px]">
              <span className="max-w-28 max-[380px]:max-w-full truncate text-xs font-bold sm:text-sm">
                {account?.name ? `Olá, ${account.name}` : account === undefined ? 'Minha conta' : 'Olá,'}
              </span>
              {account !== undefined && <span className="text-[11px] text-neutral-300">{account ? 'Minha conta' : 'Entre ou Cadastre-se'}</span>}
            </span>
          </Link>
          {/* Cart Button */}
          <Link
            href="/carrinho"
            className="cursor-pointer relative flex items-center gap-2.5 max-[380px]:gap-1 bg-[#FFD900] text-[#121415] hover:bg-white hover:text-black font-bold uppercase tracking-wider px-2 sm:px-4 py-2.5 transition-all shadow-[0_0_15px_rgba(255,217,0,0.3)]"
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
        <form role="search" onSubmit={submitSearch} className="w-full min-w-0 flex items-center bg-[#1e2021] border border-[#333537] focus-within:border-[#FFD900] px-3 py-2">
          <button type="submit" aria-label="Pesquisar" className="shrink-0 mr-2 text-[#c6c9ac] hover:text-[#FFD900] cursor-pointer"><Search size={16} /></button>
          <input
            type="text" enterKeyHint="search" aria-label="Buscar camisas"
            placeholder="Buscar manto, clube ou seleção..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-w-0 w-full bg-transparent text-xs text-white placeholder-[#c6c9ac]/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button" aria-label="Apagar pesquisa" onClick={() => setSearchQuery('')}
              className="text-xs font-bold text-[#c6c9ac] hover:text-white"
            >
              ✕
            </button>
          )}
        </form>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div id="mobile-navigation" className="xl:hidden max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain bg-[#121415] border-b border-[#333537] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-2 text-sm font-bold uppercase tracking-wider">
            {mobileLinks.map(([href, label]) => {
              const content = <>{label}<ChevronDown aria-hidden size={16} className="-rotate-90 text-[#FFD900]" /></>;
              const closeMenu = () => { setSearchQuery(''); setMobileMenuOpen(false); };
              return href === '/selecoes/' ? (
                <a key={href} href={getAssetUrl(href)} onClick={closeMenu} className={mobileItem}>{content}</a>
              ) : (
                <Link key={href} href={href} onClick={closeMenu} className={mobileItem}>{content}</Link>
              );
            })}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleWhatsAppContact();
              }}
              className={mobileItem}
            >
              <span className="flex items-center gap-2"><WhatsAppIcon size={16} /> Encomendar pelo WhatsApp</span>
              <ChevronDown aria-hidden size={16} className="-rotate-90 shrink-0 text-[#FFD900]" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
