'use client';
import GenderFilter from '@/components/GenderFilter';
import type { GenderFilterValue } from '@/lib/productTitle';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import ReadyDeliverySwitch, { useReadyDelivery } from '@/components/ReadyDeliverySwitch';
import ProductCard from '@/components/ProductCard';
import CatalogPhoto from '@/components/CatalogPhoto';
import { useStore } from '@/contexts/StoreContext';
import { ArrowLeft, Filter, X, Trophy } from 'lucide-react';

interface Props {
  slug: string;
}

export default function ChampionshipSlugPage({ slug }: Props) {
  const { products, categories, categoryStatus } = useStore();

  const category = categories.find((c) => c.type === 'championship' && c.slug === slug);
  const categoryProducts = useMemo(() => {
    return products.filter((p) => p.subcategory.toLowerCase() === slug.toLowerCase());
  }, [products, slug]);

  const [selectedTeam, setSelectedTeam] = useState<string>('all');
  const [selectedSeason, setSelectedSeason] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<GenderFilterValue>('all');
  const [selectedVersion, setSelectedVersion] = useState<string>('all');
  const { readyOnly, setReadyOnly, visible, status } = useReadyDelivery(categoryProducts);

  const availableTeams = useMemo(() => {
    const teams = new Set(categoryProducts.map((p) => p.team));
    return Array.from(teams).sort();
  }, [categoryProducts]);

  const availableSeasons = useMemo(() => {
    const seasons = new Set(categoryProducts.map((p) => p.season));
    return Array.from(seasons).sort();
  }, [categoryProducts]);

  const filteredProducts = useMemo(() => {
    return visible.filter((p) => {
      if (selectedTeam !== 'all' && p.team !== selectedTeam) return false;
      if (selectedSeason !== 'all' && p.season !== selectedSeason) return false;
      if (genderFilter !== 'all' && p.gender !== genderFilter) return false;
      if (selectedVersion !== 'all' && p.version !== selectedVersion) return false;
      return true;
    });
  }, [visible, selectedTeam, selectedSeason, selectedVersion, genderFilter]);

  const hasActiveFilters = selectedTeam !== 'all' || selectedSeason !== 'all' || selectedVersion !== 'all' || genderFilter !== 'all' || readyOnly;

  const clearFilters = () => {
    setSelectedTeam('all');
    setSelectedSeason('all');
    setSelectedVersion('all');
    setGenderFilter('all');
    setReadyOnly(false);
  };

  if (!category && categoryStatus === 'loading') return <p role="status" className="p-8">Carregando categoria…</p>;
  if (!category && categoryStatus === 'error') return <p role="alert" className="p-8">Não foi possível carregar a categoria.</p>;
  if (!category) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="bg-[#1e2021] border border-[#333537] p-5 sm:p-8 text-center max-w-md w-full shadow-2xl">
          <div className="w-16 h-16 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center mx-auto mb-3">
            <Trophy size={32} />
          </div>
          <h1 className="text-xl font-bold uppercase text-white font-headline-sm mb-1">
            Campeonato não encontrado
          </h1>
          <p className="text-xs text-[#c6c9ac] mb-6 font-mono">Não localizamos a liga solicitada.</p>
          <Link
            href="/campeonatos"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#FFD900] text-[#121415] text-xs font-black uppercase tracking-wider"
          >
            <ArrowLeft size={15} /> Voltar para Campeonatos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-4 md:mb-6">
          <Link href="/" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span>/</span>
          <Link href="/campeonatos" className="hover:text-[#FFD900] transition-colors">Campeonatos</Link>
          <span>/</span>
          <span className="text-[#FFD900]">{category.name}</span>
        </nav>

        {/* Header Banner */}
        <div className="bg-[#1e2021] border border-[#333537] p-4 sm:p-6 mb-5 md:mb-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-16 h-16 bg-surface-container flex items-center justify-center overflow-hidden shrink-0 p-1">
              {category.imageUrl ? (
                <CatalogPhoto src={category.imageUrl} alt={category.name} className="w-full h-full object-contain" />
              ) : (
                <Trophy size={28} className="text-[#FFD900]" />
              )}
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono font-bold text-[#FFD900] tracking-widest mb-0.5">
                {category.country || category.continent}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-white font-headline-md">
                {category.name}
              </h1>
              <p className="text-[#c6c9ac] text-xs mt-0.5 font-mono">
                Mantos titulares, reservas e edições especiais dos maiores clubes
              </p>
            </div>
          </div>
        </div>

        <div className="mb-3"><ReadyDeliverySwitch checked={readyOnly} onChange={setReadyOnly} /></div>
        <div className="bg-[#1e2021] border border-[#333537] p-4 mb-5 md:mb-6">
          <div className="flex flex-wrap gap-2 items-center justify-between pb-3 border-b border-[#333537]/60 mb-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-white">
              <Filter size={15} className="text-[#FFD900]" />
              <span aria-live="polite">Filtrar Mantos ({filteredProducts.length} de {categoryProducts.length})</span>
            </div>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-xs font-mono text-[#ffb4ab] hover:underline flex items-center gap-1 transition"
              >
                <X size={13} /> Limpar Filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Filter by Team */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1">Clube:</label>
              <select
                value={selectedTeam}
                onChange={e => setSelectedTeam(e.target.value)}
                className="w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] text-xs font-mono text-white p-2 focus:outline-none"
              >
                <option value="all">Todos os Clubes</option>
                {availableTeams.map((team) => (
                  <option key={team} value={team}>{team}</option>
                ))}
              </select>
            </div>

            {/* Filter by Season */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1">Temporada:</label>
              <select
                value={selectedSeason}
                onChange={e => setSelectedSeason(e.target.value)}
                className="w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] text-xs font-mono text-white p-2 focus:outline-none"
              >
                <option value="all">Todas as Temporadas</option>
                {availableSeasons.map((season) => (
                  <option key={season} value={season}>{season}</option>
                ))}
              </select>
            </div>

            <GenderFilter value={genderFilter} onChange={setGenderFilter} />

            {/* Filter by Version */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1">Versão:</label>
              <select
                value={selectedVersion}
                onChange={e => setSelectedVersion(e.target.value)}
                className="w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] text-xs font-mono text-white p-2 focus:outline-none"
              >
                <option value="all">Todas as Versões</option>
                <option value="torcedor">Torcedor</option>
                <option value="jogador">Jogador</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {status === 'loading' ? <p role="status">Carregando camisas…</p>
          : status === 'error' ? <p role="alert">Não foi possível consultar a disponibilidade.</p>
          : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="bg-[#1e2021] border border-[#333537] p-5 sm:p-8 text-center max-w-lg mx-auto shadow-2xl">
            <h3 className="font-headline-sm text-lg font-bold uppercase text-white mb-2">
              Nenhuma camisa encontrada com esses filtros
            </h3>
            <p className="text-xs text-[#c6c9ac] mb-6 font-mono">
              Limpe os filtros para ver todas as camisas desta categoria.
            </p>
            <button
              onClick={clearFilters}
              className="px-6 py-2.5 bg-[#FFD900] text-[#121415] text-xs font-black uppercase tracking-wider"
            >
              Limpar Filtros
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
