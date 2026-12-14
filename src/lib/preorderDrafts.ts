import { deleteField, doc, getFirestore, onSnapshot, runTransaction } from 'firebase/firestore';
import { getFirebaseApp } from '@/lib/firebase';
import { applyPreorderRules } from '@/lib/preorderPricing';
import { storeProduct } from '@/lib/catalogProduct';
import type { Product } from '@/types';

function draftsRef() {
  const app = getFirebaseApp();
  if (!app) throw new Error('Firebase indisponível.');
  return doc(getFirestore(app), 'preorderDrafts', 'catalog');
}

export function watchDrafts(receive: (items: Product[]) => void, fail: () => void) {
  return onSnapshot(draftsRef(), snapshot => {
    const data = snapshot.data();
    const items: Product[] = Object.entries(data?.items ?? {}).map(([id, fields]) => applyPreorderRules<Product>({
      ...data?.defaults, ...fields as Partial<Product>, id,
    }));
    receive(items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
  }, fail);
}

export async function finishDraft(id: string, product?: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) {
  const drafts = draftsRef();
  const catalog = doc(drafts.firestore, 'jopiStore', 'products');
  await runTransaction(drafts.firestore, async transaction => {
    const pending = await transaction.get(drafts);
    if (!pending.data()?.items?.[id]) throw new Error('Este cadastro já foi processado.');
    if (product) {
      if (!product.images.some(image => image.trim())) throw new Error('Adicione uma foto.');
      const current = await transaction.get(catalog);
      const items: Product[] = current.data()?.items;
      if (!Array.isArray(items) || items.some(item => item.id === id)) throw new Error('Catálogo indisponível ou cadastro duplicado.');
      const now = new Date().toISOString();
      const entry = applyPreorderRules({ ...product, id, createdAt: now, updatedAt: now, ...(product.featured && { featuredAt: now }) });
      transaction.update(catalog, { items: [JSON.parse(JSON.stringify(storeProduct(entry))), ...items] });
    }
    transaction.update(drafts, { [`items.${id}`]: deleteField() });
  });
}
