import { deleteField, doc, getFirestore, onSnapshot, runTransaction } from 'firebase/firestore';
import { getFirebaseApp } from '@/lib/firebase';
import { applyPreorderRules } from '@/lib/preorderPricing';
import { storeProduct } from '@/lib/catalogProduct';
import { writeCatalog } from '@/lib/catalogStorage';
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
  await runTransaction(drafts.firestore, async transaction => {
    const pending = await transaction.get(drafts);
    if (!pending.data()?.items?.[id]) throw new Error('Este cadastro já foi processado.');
    if (product) {
      if (!product.images.some(image => image.trim())) throw new Error('Adicione uma foto.');
      const now = new Date().toISOString();
      const entry = applyPreorderRules({ ...product, id, createdAt: now, updatedAt: now, ...(product.featured && { featuredAt: now }) });
      await writeCatalog(drafts.firestore, transaction, items => [storeProduct(entry), ...items]);
    }
    transaction.update(drafts, { [`items.${id}`]: deleteField() });
  });
}
