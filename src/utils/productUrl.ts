import { sampleProducts } from '@/data/sample-products';

const staticPages = new Set(sampleProducts.map(product => product.id));

export function productUrl(id: string) {
  const encoded = encodeURIComponent(id);
  return staticPages.has(id) ? '/produto/' + encoded : '/produto/?id=' + encoded;
}
