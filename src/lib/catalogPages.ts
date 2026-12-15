import type { Product } from '@/types';
import { readProduct, type StoredProduct } from './catalogProduct';

// Os campos conferidos pelas regras ficam nativos. O restante viaja como JSON
// em paralelo, sem repetir os tipos do protocolo Firestore para cada atributo.
const saleKeys = ['id', 'name', 'price', 'sizes', 'inStock', 'isReadyDelivery',
  'hasCustomizationOption', 'customizationPrice', 'hasPatchOption', 'patchPrice'] as const;
type Sale = Pick<StoredProduct, typeof saleKeys[number]>;
export type CatalogPage = { items: Sale[]; details: string; count?: number; legacy?: boolean };
export type Location = { catalogPage: string; catalogIndex: number };
const positions = new WeakMap<Product, Location>();
export const catalogPosition = (product: Product) => positions.get(product);

const encoder = new TextEncoder();
// Margem para os campos internos, índices de arrays e números binários do Firestore.
const pageBudget = 768 * 1024;

function checkIds(items: StoredProduct[]) {
  if (items.some(item => !item.id) || new Set(items.map(item => item.id)).size !== items.length)
    throw new Error('Há camisas sem identificação ou com código duplicado.');
}

export function packCatalog(products: StoredProduct[]): CatalogPage[] {
  checkIds(products);
  const pages: CatalogPage[] = [];
  let rows: Sale[] = [], details: string[] = [], used = 0;
  let schemas = new Map<string, number>();
  function flush() {
    // Cada conjunto de nomes de campos aparece uma única vez no bloco.
    const keys = [...schemas.keys()].join(',');
    pages.push({ items: rows.reverse(), details: `[[${keys}],[${details.reverse().join(',')}]]` });
    rows = []; details = []; used = 0;
    schemas = new Map();
  }
  // Os cadastros novos entram no início. Empacotar do fim evita deslocar os blocos antigos.
  for (let i = products.length - 1; i >= 0; i--) {
    const extra = { ...products[i] };
    const sale = Object.fromEntries(saleKeys.filter(k => extra[k] !== undefined).map(k => [k, extra[k]])) as Sale;
    for (const key of saleKeys) Reflect.deleteProperty(extra, key);
    const keys = Object.keys(extra).filter(k => extra[k as keyof typeof extra] !== undefined).sort();
    const schema = JSON.stringify(keys);
    const values = keys.map(k => extra[k as keyof typeof extra]);
    const schemaSize = encoder.encode(schema).length + 1;
    const size = encoder.encode(JSON.stringify(sale)).length + encoder.encode(JSON.stringify(values)).length + 96;
    if (size + schemaSize > pageBudget) throw new Error('Cadastro muito grande. Reduza o texto ou os links da camisa.');
    if (used + size + (schemas.has(schema) ? 0 : schemaSize) > pageBudget) flush();
    if (!schemas.has(schema)) { schemas.set(schema, schemas.size); used += schemaSize; }
    rows.push(sale); details.push(JSON.stringify([schemas.get(schema), ...values])); used += size;
  }
  flush();
  pages[0].count = pages.length;
  return pages;
}

export function unpackPage(page: CatalogPage): StoredProduct[] {
  const [schemas, details] = JSON.parse(page.details);
  if (!Array.isArray(details) || details.length !== page.items.length) throw new Error('Bloco de catálogo incompleto.');
  return page.items.map((sale, i) => {
    const [index, ...values] = details[i];
    const keys: string[] = schemas[index];
    if (keys.length !== values.length) throw new Error('Cadastro incompleto.');
    return { ...Object.fromEntries(keys.map((key, j) => [key, values[j]])), ...sale } as StoredProduct;
  });
}

export function decodePage(id: string, page: CatalogPage) {
  return unpackPage(page).map((stored, index) => {
    const product = readProduct(stored);
    positions.set(product, { catalogPage: id, catalogIndex: index });
    return product;
  });
}

export function joinPages<T extends StoredProduct>(pages: Map<string, T[]>, count: number) {
  if (!count || count !== pages.size) throw new Error('Catálogo incompleto.');
  const items = Array.from({ length: count }, (_, i) => {
    const rows = pages.get(String(count - i - 1));
    if (!rows) throw new Error('Bloco de catálogo ausente.');
    return rows;
  }).flat();
  checkIds(items);
  return items;
}
