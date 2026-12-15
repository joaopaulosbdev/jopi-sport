'use client';
import CatalogPhoto from '@/components/CatalogPhoto';
import { championshipUrl, nationalTeamUrl } from '@/utils/championshipUrl';

import React from 'react';
import Link from 'next/link';
import { Category } from '@/types';
import { ArrowRight, Trophy, Globe2 } from 'lucide-react';

interface CategoryCardProps {
  category: Category;
}

export default function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      href={category.type === 'championship' ? championshipUrl(category.slug) : nationalTeamUrl(category.slug)}
      className="group flex min-w-0 flex-col gap-2 border border-[#333537] bg-[#1e2021] p-3 transition-colors hover:border-[#FFD900] focus-visible:outline-[#FFD900] sm:p-4"
    >
      <div className="flex items-center justify-between">
        {category.imageUrl ? (
          <div className="size-10 sm:size-12 group-hover:scale-105 transition-transform">
            <CatalogPhoto loading="lazy"
              src={category.imageUrl}
              alt=""
              className="w-full h-full object-contain"
            />
          </div>
        ) : (
          <div className="size-10 sm:size-12 text-[#FFD900] flex items-center justify-center group-hover:scale-105 transition-transform">
            {category.type === 'championship' ? <Trophy size={20} /> : <Globe2 size={20} />}
          </div>
        )}

        <ArrowRight aria-hidden size={18} className="text-[#FFD900] group-hover:translate-x-0.5 transition-transform" />
      </div>

      <div>
        <h3 className="font-headline-sm font-bold text-base sm:text-lg text-white group-hover:text-[#FFD900] uppercase tracking-wide break-words transition-colors">
          {category.name}
        </h3>

        {category.country && (
          <p className="text-xs font-mono text-[#c6c9ac] mt-0.5">{category.country}</p>
        )}
        {category.continent && !category.country && (
          <p className="text-xs font-mono text-[#c6c9ac] mt-0.5">{category.continent}</p>
        )}
      </div>

    </Link>
  );
}
