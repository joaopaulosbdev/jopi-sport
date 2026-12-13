'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Category } from '@/types';
import { championshipUrl, leagueLogo } from '@/utils/championshipUrl';
import { recordFilter } from '@/lib/filterUsage';
import { filterId } from '@/lib/catalogFilters';
import CatalogPhoto from './CatalogPhoto';

function LeagueLogo({ league }: { league: Category }) {
  const src = leagueLogo(league.slug, league.imageUrl);
  const [failed, setFailed] = useState('');
  const words = league.name.trim().split(/\s+/);
  const initials = words.length === 1 ? words[0].slice(0, 3) : words.map(word => word[0]).join('').slice(0, 3);
  return (
    <span className="flex h-28 items-center justify-center border border-[#333537] bg-[#1e2021] p-4 transition-colors group-hover:border-[#FFD900]">
      {src && failed !== src
        ? <CatalogPhoto src={src} alt="" loading="lazy" className="h-full w-full object-contain" onError={() => setFailed(src)} />
        : <span aria-hidden className="font-headline-md text-3xl font-bold uppercase text-[#FFD900]">{initials}</span>}
    </span>
  );
}

export default function LeagueStrip({ leagues }: { leagues: Category[] }) {
  const [paused, setPaused] = useState(false);
  // Each half must cover the entire 1184px shelf, even with only a few leagues.
  const count = Math.ceil(8 / leagues.length) * leagues.length;
  return (
    <section aria-labelledby="league-title" className="mx-auto max-w-7xl px-4 lg:px-12">
      <div className="mb-6 flex items-center justify-between gap-3 border-b border-[#333537] pb-4">
        <h2 id="league-title" className="flex items-center gap-2 font-headline-md text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
          <span className="h-6 w-2.5 shrink-0 bg-[#FFD900]" />
          CAMISAS POR LIGA OU CAMPEONATO
        </h2>
        <button type="button" className="grid size-10 shrink-0 place-items-center border border-[#333537] text-[#FFD900] hover:border-[#FFD900] motion-reduce:hidden"
          aria-label={paused ? 'Retomar movimento das ligas' : 'Pausar movimento das ligas'} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <div className="league-window" data-paused={paused}>
        <div className="league-track" style={{ animationDuration: `${count * 4}s` }}>
          {Array.from({ length: count * 2 }, (_, index) => {
            const league = leagues[index % leagues.length];
            const copy = index >= leagues.length;
            return (
              <Link key={league.id + '-' + index} href={championshipUrl(league.slug)} prefetch={false}
                aria-hidden={copy} tabIndex={copy ? -1 : 0} onClick={() => recordFilter(filterId('category', league.slug))}
                className="group w-[152px] shrink-0 px-2 text-center text-sm font-bold text-white hover:text-[#FFD900] focus-visible:outline-offset-[-2px]">
                <LeagueLogo league={league} />
                <span className="mt-3 block break-words">{league.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
