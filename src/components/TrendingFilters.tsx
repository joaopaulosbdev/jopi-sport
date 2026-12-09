'use client';

import { useEffect, useState } from 'react';
import { collection, getFirestore, onSnapshot, query, where } from 'firebase/firestore';
import { Flame } from 'lucide-react';
import { getFirebaseApp } from '@/lib/firebase';
import type { CatalogFilter } from '@/lib/catalogFilters';

export default function TrendingFilters({options, onSelect}: {options: CatalogFilter[]; onSelect: (id: string) => void}) {
  const [counts,setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    const app = getFirebaseApp();
    if (!app) return;
    const positive = query(collection(getFirestore(app), 'filterUsage'), where('count','>',0));
    return onSnapshot(positive, snap => setCounts(Object.fromEntries(snap.docs.map(d => [d.id, d.data().count]))));
  }, []);
  const ranked = options.filter(o => counts[o.id] > 0)
    .sort((a,b) => counts[b.id] - counts[a.id] || a.label.localeCompare(b.label,'pt-BR')).slice(0,8);
  if (!ranked.length) return null;
  return <div className="border-t border-[#333537] bg-[#0c0e10] py-2.5 px-4 lg:px-12 overflow-x-auto">
    <div className="max-w-7xl mx-auto flex items-center gap-2 min-w-max">
      <span className="text-xs font-bold uppercase text-[#FFD900] flex items-center gap-1"><Flame size={14}/> Em alta</span>
      {ranked.map(filter => <button key={filter.id} onClick={() => onSelect(filter.id)}
        className="text-xs font-bold text-neutral-200 hover:text-[#FFD900] bg-[#1e2021] border border-[#333537] px-3 py-1">
        {filter.label}
      </button>)}
    </div>
  </div>;
}
