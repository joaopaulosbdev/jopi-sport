'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Category } from '@/types';
import { championshipUrl, leagueLogo } from '@/utils/championshipUrl';
import { catalogPhotoId, loadCatalogPhoto } from '@/lib/catalogPhotos';

function LeagueLogo({ league }: { league: Category }) {
  const src = leagueLogo(league.slug, league.imageUrl);
  const id = catalogPhotoId(src);
  const [logo, setLogo] = useState<{id: string; url: string}>();
  const [failed, setFailed] = useState('');
  // Todas as cópias da faixa compartilham a mesma leitura por imagem.
  useEffect(() => {
    if (!id) return;
    let active = true;
    let timer: number | undefined;
    async function load(key: string, attempt = 0) {
      try {
        const url = await loadCatalogPhoto(key);
        if (active) setLogo({id: key, url});
      } catch {
        if (active && attempt < 2) timer = window.setTimeout(() => load(key, attempt + 1), 800 * (attempt + 1));
      }
    }
    void load(id);
    return () => { active = false; window.clearTimeout(timer); };
  }, [id]);
  const url = id ? (logo?.id === id ? logo.url : undefined) : src;
  const words = league.name.trim().split(/\s+/);
  const initials = words.length === 1 ? words[0].slice(0, 3) : words.map(word => word[0]).join('').slice(0, 3);
  return (
    <span className="flex h-12 items-center justify-center sm:h-16">
      {url && failed !== url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" loading="eager" className="h-full w-full object-contain" onError={() => setFailed(url)} />
        : <span aria-hidden className="font-headline-md text-xl font-bold uppercase text-[#FFD900] sm:text-3xl">{initials}</span>}
    </span>
  );
}

export default function LeagueStrip({ leagues }: { leagues: Category[] }) {
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const drag = useRef<{ id: number; x: number; start: number; animation: Animation; duration: number; width: number } | null>(null);
  const moved = useRef(false);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return;
    moved.current = false;
    if (event.pointerType === 'mouse') return;
    const track = event.currentTarget.firstElementChild;
    const animation = track?.getAnimations()[0];
    const duration = Number(animation?.effect?.getTiming().duration);
    // Reduced motion and keyboard navigation already use native scrolling.
    if (!track || !animation || !duration) return;
    setInteracting(true);
    drag.current = {
      id: event.pointerId, x: event.clientX, animation, duration,
      start: Number(animation.currentTime), width: track.getBoundingClientRect().width / 2,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    const distance = gesture.x - event.clientX;
    if (!moved.current && Math.abs(distance) < 7) return;
    if (!moved.current) event.currentTarget.setPointerCapture(event.pointerId);
    moved.current = true;
    // Seek within one repeated half so either direction wraps without a jump.
    const { animation, start, duration, width } = gesture;
    const time = start + distance * duration / width;
    animation.currentTime = ((time % duration) + duration) % duration;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    setInteracting(false);
  }
  // Each half must cover the entire 1184px shelf, even with only a few leagues.
  const count = Math.ceil(11 / leagues.length) * leagues.length;
  return (
    <section aria-labelledby="league-title" className="mx-auto max-w-7xl px-4 lg:px-12">
      <div className="mb-3 flex items-center justify-between gap-3 sm:mb-5">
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
        onPointerLeave={event => { if (event.pointerType === 'mouse') setInteracting(false); }}
        onPointerDown={startDrag} onPointerMove={moveDrag}
        onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={event => { if (event.target === event.currentTarget) endDrag(event); }}
        onClickCapture={event => {
          if (moved.current && event.detail > 0) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}>
        <div className="league-track" style={{ animationDuration: `${count * 4}s` }}>
          {Array.from({ length: count * 2 }, (_, index) => {
            const league = leagues[index % leagues.length];
            const copy = index >= leagues.length;
            return (
              <Link key={league.id + '-' + index} href={championshipUrl(league.slug)} prefetch={false}
                aria-hidden={copy} tabIndex={copy ? -1 : 0}
                className="w-[84px] shrink-0 px-1 text-center text-[11px] leading-tight sm:w-28 sm:px-1.5 sm:text-[13px] font-bold text-white hover:text-[#FFD900] focus-visible:outline-offset-[-2px]">
                <LeagueLogo league={league} />
                <span className="mt-2 block break-words">{league.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
