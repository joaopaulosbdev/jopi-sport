import { collection, doc, onSnapshot, type Firestore, type Transaction } from 'firebase/firestore';
import type { Product } from '@/types';
import type { StoredProduct } from './catalogProduct';
import { type CatalogPage, decodePage, joinPages, packCatalog, unpackPage } from './catalogPages';

export function watchCatalog(db: Firestore, receive: (products: Product[]) => void, fail: () => void) {
  const pages = new Map<string, Product[]>();
  return onSnapshot(collection(db, 'catalogPages'), { includeMetadataChanges: true }, snap => {
    try {
      const changed = new Set(snap.docChanges().map(c => c.doc.id));
      const current = new Set(snap.docs.map(d => d.id));
      for (const key of pages.keys()) if (!current.has(key)) pages.delete(key);
      for (const d of snap.docs) {
        if (!pages.has(d.id) || changed.has(d.id))
          pages.set(d.id, decodePage(d.id, d.data() as CatalogPage));
      }
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites)
        receive(joinPages(pages, snap.docs.find(d=>d.id==='0')?.get('count')));
    } catch { pages.clear(); fail(); }
  }, fail);
}

export type CatalogChange = (items: StoredProduct[]) => StoredProduct[];

export async function writeCatalog(db: Firestore, tx: Transaction, change: CatalogChange) {
  const ref = (i: number) => doc(db, 'catalogPages', String(i));
  const first = await tx.get(ref(0));
  const count = first.get('count');
  if (!Number.isSafeInteger(count) || count < 1) throw new Error('Catálogo indisponível.');
  const rest = await Promise.all(Array.from({length: count - 1}, (_, i) => tx.get(ref(i + 1))));
  const docs = [first, ...rest];
  const pages = new Map(docs.map(d => [d.id, unpackPage(d.data() as CatalogPage)]));
  const next = packCatalog(change(joinPages(pages, count)));
  next.forEach((page, i) => {
    const previous = docs[i]?.data();
    if (!previous || previous.legacy || previous.count !== page.count || previous.details !== page.details ||
        page.items.length !== previous.items.length || page.items.some((row, j) => {
          const old = previous.items[j];
          return Object.keys(old).length !== Object.keys(row).length ||
            Object.entries(row).some(([key,value]) => JSON.stringify(value) !== JSON.stringify(old[key]));
        })) tx.set(ref(i), page);
  });
  for (let i = next.length; i < count; i++) tx.delete(ref(i));
}
