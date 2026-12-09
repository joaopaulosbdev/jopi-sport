'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ProductDetail from './[id]/client';

function CatalogProduct() {
  const id = useSearchParams().get('id') || '';
  return <ProductDetail key={id} id={id} />;
}

export default function ProductPage() {
  return <Suspense fallback={<p>Carregando camisa…</p>}><CatalogProduct /></Suspense>;
}
