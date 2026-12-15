import type { Product } from '@/types';
import { applyPreorderRules } from './preorderPricing';
import { shirtSizes } from './shirtSizes';

type StoredProduct = Omit<Product, 'description' | 'updatedAt' | 'featured' | 'isNew'> &
  Partial<Pick<Product, 'description' | 'updatedAt' | 'featured' | 'isNew'>> & { f?: number };

export const bulkFields = {
  inStock: 'Venda habilitada', featured: 'Destaque na Home',
  isNew: 'Exibir em lançamentos', hasCustomizationOption: 'Personalizar nome e número',
} as const;
export type BulkChanges = Partial<Record<keyof typeof bulkFields, boolean>>;

// O catálogo inteiro ocupa um documento. Só omitimos valores que a leitura
// consegue reconstruir sem perder informações das encomendas.
export function storeProduct(product: Product): StoredProduct {
  if (product.isReadyDelivery) return product;
  const stored: StoredProduct = { ...product };
  if (stored.updatedAt === stored.createdAt) delete stored.updatedAt;
  if (stored.description === '') delete stored.description;
  if (stored.featured === false) delete stored.featured;
  // Uma data numérica também representa o destaque, sem repetir dois campos em milhares de itens.
  if (stored.featured && stored.featuredAt && Number.isFinite(Date.parse(stored.featuredAt))) {
    stored.f = Date.parse(stored.featuredAt);
    delete stored.featured;
    delete stored.featuredAt;
  }
  if (stored.isNew === false) delete stored.isNew;
  stored.sizes = product.sizes.filter(size => !shirtSizes.includes(size));
  return stored;
}

export function readProduct(stored: StoredProduct): Product {
  const { f, ...fields } = stored;
  return applyPreorderRules({
    description: '', featured: false, isNew: false, updatedAt: stored.createdAt,
    ...fields,
    ...(f != null && { featured: true, featuredAt: new Date(f).toISOString() }),
  });
}

export function bulkUpdate(items: StoredProduct[], ids: Set<string>, changes: BulkChanges) {
  if (!ids.size || !Object.keys(changes).length || Object.entries(changes).some(([key, value]) =>
    !Object.hasOwn(bulkFields, key) || typeof value !== 'boolean')) throw new Error('Seleção ou ação inválida.');
  const now = new Date().toISOString();
  let found = 0;
  const next = items.map(item => {
    if (!ids.has(item.id)) return item;
    found++;
    const product = readProduct(item);
    const updated = { ...product, price: item.price, ...changes };
    if (changes.featured === true && !product.featured) updated.featuredAt = now;
    if (changes.featured === false) delete updated.featuredAt;
    return storeProduct(updated);
  });
  if (found !== ids.size) throw new Error('O catálogo mudou. Confira a seleção.');
  return next;
}
