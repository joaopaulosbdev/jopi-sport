import type { Product } from '@/types';
import { applyPreorderRules } from './preorderPricing';
import { shirtSizes } from './shirtSizes';

type StoredProduct = Omit<Product, 'description' | 'updatedAt' | 'featured' | 'isNew'> &
  Partial<Pick<Product, 'description' | 'updatedAt' | 'featured' | 'isNew'>>;

// O catálogo inteiro ocupa um documento. Só omitimos valores que a leitura
// consegue reconstruir sem perder informações das encomendas.
export function storeProduct(product: Product): StoredProduct {
  if (product.isReadyDelivery) return product;
  const stored: StoredProduct = { ...product };
  if (stored.updatedAt === stored.createdAt) delete stored.updatedAt;
  if (stored.description === '') delete stored.description;
  if (stored.featured === false) delete stored.featured;
  if (stored.isNew === false) delete stored.isNew;
  stored.sizes = product.sizes.filter(size => !shirtSizes.includes(size));
  return stored;
}

export function readProduct(stored: StoredProduct): Product {
  return applyPreorderRules({
    description: '', featured: false, isNew: false, updatedAt: stored.createdAt,
    ...stored,
  });
}
