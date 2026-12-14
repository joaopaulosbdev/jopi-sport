'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Category } from '@/types';
import { championshipUrl, leagueLogo } from '@/utils/championshipUrl';
import CatalogPhoto from './CatalogPhoto';

function LeagueLogo({ league }: { league: Category }) {
  const src = leagueLogo(league.slug, league.imageUrl);
  const [failed, setFailed] = useState('');
  const words = league.name.trim().split(/\s+/);
  const initials = words.length === 1 ? words[0].slice(0, 3) : words.map(word => word[0]).join('').slice(0, 3);
  return (
    <span className="flex h-[72px] items-center justify-center bg-surface-container p-2 sm:h-28 sm:p-4">
      {src && failed !== src
        ? <CatalogPhoto src={src} alt="" loading="lazy" className="h-full w-full object-contain" onError={() => setFailed(src)} />
        : <span aria-hidden className="font-headline-md text-xl font-bold uppercase text-[#FFD900] sm:text-3xl">{initials}</span>}
    </span>
  );
}

export default function LeagueStrip({ leagues }: { leagues: Category[] }) {
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  // Each half must cover the entire 1184px shelf, even with only a few leagues.
  const count = Math.ceil(8 / leagues.length) * leagues.length;
  return (
    <section aria-labelledby="league-title" className="mx-auto max-w-7xl px-4 lg:px-12">
      <div className="mb-3 flex items-center justify-between gap-3 sm:mb-6">
        <h2 id="league-title" className="flex items-center gap-2 font-headline-md text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
          <span className="h-6 w-2.5 shrink-0 bg-[#FFD900]" />
          CAMISAS POR LIGA OU CAMPEONATO
        </h2>
        <button type="button" className="grid size-10 shrink-0 place-items-center text-[#FFD900] hover:text-white motion-reduce:hidden"
          aria-label={paused ? 'Retomar movimento das ligas' : 'Pausar movimento das ligas'} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <div className="league-window" data-paused={paused || interacting}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setInteracting(true); }}
        onPointerLeave={() => setInteracting(false)}
        onPointerDown={event => { if (event.pointerType !== 'mouse') setInteracting(true); }}
        onPointerUp={event => { if (event.pointerType !== 'mouse') setInteracting(false); }}
        onPointerCancel={() => setInteracting(false)}>
        <div className="league-track" style={{ animationDuration: `${count * 4}s` }}>
          {Array.from({ length: count * 2 }, (_, index) => {
            const league = leagues[index % leagues.length];
            const copy = index >= leagues.length;
            return (
              <Link key={league.id + '-' + index} href={championshipUrl(league.slug)} prefetch={false}
                aria-hidden={copy} tabIndex={copy ? -1 : 0}
                className="w-[104px] shrink-0 px-1 text-center text-xs sm:w-[152px] sm:px-2 sm:text-sm font-bold text-white hover:text-[#FFD900] focus-visible:outline-offset-[-2px]">
                <LeagueLogo league={league} />
                <span className="mt-2 block break-words sm:mt-3">{league.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
