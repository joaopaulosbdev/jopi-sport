'use client';

import {item as metricItem,measure} from '@/lib/metrics';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Product, CartItem, StoreConfig, Category, AdminUser } from '@/types';
import { sampleProducts } from '@/data/sample-products';
import { watchCatalog, writeCatalog, type CatalogChange } from '@/lib/catalogStorage';
import { applyPreorderRules } from '@/lib/preorderPricing';
import { FREE_SHIPPING_QUANTITY } from '@/lib/orders';
import { bulkUpdate, type BulkChanges, readProduct, storeProduct } from '@/lib/catalogProduct';
import { initialCategories } from '@/data/categories';
import { getFirebaseApp, getFirebaseAuth, signOutFirebase } from '@/lib/firebase';
import { onIdTokenChanged } from 'firebase/auth';
import { collection, doc, getFirestore, onSnapshot, runTransaction, setDoc } from 'firebase/firestore';

interface AddToCartParams {
  product: Product;
  size: string;
  quantity?: number;
  customName?: string;
  customNumber?: string;
  includePatch?: boolean;
}

import type { SizeCharts } from '@/lib/shirtSizes';
type SiteConfig = StoreConfig & {
  heroTitle: string;
  heroDescription: string;
  footerDescription: string;
  sizeCharts?: SizeCharts;
  faqTitle: string;
  faqItems: { question: string; answer: string }[];
};

interface StoreContextType {
  stock: Record<string, number>;
  inventoryStatus: 'loading' | 'ready' | 'error';
  setStockQuantity: (id: string, expected: number, quantity: number) => Promise<void>;
  catalogStatus: 'loading' | 'ready' | 'error';
  products: Product[];
  categories: Category[];
  categoryStatus: 'loading' | 'ready' | 'error';
  cart: CartItem[];
  addToCart: (params: AddToCartParams) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  storeConfig: SiteConfig;
  configReady: boolean;
  updateStoreConfig: (newConfig: Partial<SiteConfig>) => Promise<void>;
  isAdmin: boolean;
  accessStatus: AccessStatus;
  adminUser: AdminUser | null;
  logout: () => void;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  updateProducts: (ids: Set<string>, changes: BulkChanges) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  resetToDefaultProducts: () => Promise<void>;
  addCategory: (cat: Omit<Category, 'id'>) => Promise<void>;
  updateCategory: (id: string, cat: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  resetToDefaultCategories: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const DEFAULT_CONFIG: SiteConfig = {
  faqTitle: 'Perguntas frequentes sobre camisas de time',
  faqItems: [
    { question: 'O frete é grátis?', answer: `Em Maceió (AL), a entrega é grátis para qualquer quantidade. Nas demais cidades, o frete é grátis a partir de ${FREE_SHIPPING_QUANTITY} camisas à pronta entrega. Para 1 ou 2 camisas, consulte o frete pelo CEP na página do produto ou na sacola. Camisas sob encomenda têm frete grátis para todo o Brasil.` },
    { question: 'Como consigo o desconto no Pix?', answer: 'Selecione Pix na sacola. O desconto de 5% é aplicado automaticamente ao valor das camisas.' },
    { question: 'Em quantas vezes posso parcelar?', answer: 'No cartão de crédito, você pode pagar em até 3 vezes sem juros ou de 4 a 12 vezes com acréscimo.' },
    { question: 'Não achei a camisa que procuro. E agora?', answer: 'Clique em “Fazer pedido personalizado” acima e envie uma foto ou o nome da camisa pelo WhatsApp. Vamos consultar a disponibilidade, o preço e o prazo para você.' },
  ],
  storeName: 'Jopi Sport Shop',
  whatsappNumber: '5582988630287',
  instagram: '@jopisportshop',
  bannerText: `FRETE GRÁTIS A PARTIR DE ${FREE_SHIPPING_QUANTITY} CAMISAS • PIX OU CARTÃO 3X SEM JUROS`,
  heroTitle: 'Vista a paixão.\nVista o seu manto.',
  footerDescription: 'Mantos oficiais dos maiores clubes do futebol brasileiro, ligas europeias e seleções mundiais na Jopi Sport Shop. Personalização de nome e número com acabamento profissional e atendimento ágil no WhatsApp.',
  heroDescription: 'Mantos oficiais, edições limitadas de colecionador e clássicos retrô na Jopi Sport Shop com tecnologia de alta performance e pronta entrega para todo o Brasil.',
  pixKey: 'pix@jopisportshop.com.br',
  addressNotice: 'Enviamos para todo o Brasil',
};


type AccessStatus = 'checking' | 'signedOut' | 'denied' | 'unavailable' | 'allowed';

function storeDatabase() {
  const app = getFirebaseApp();
  if (!app) throw new Error('Firebase indisponível.');
  return getFirestore(app);
}

function storeDocument(section: string) {
  return doc(storeDatabase(), 'jopiStore', section);
}

async function changeList<T extends { id: string }>(
  section: string, defaults: T[], change: (items: T[]) => T[]
) {
  const ref = storeDocument(section);
  await runTransaction(ref.firestore, async transaction => {
    const snapshot = await transaction.get(ref);
    const current: T[] = snapshot.exists() ? snapshot.data().items : defaults;
    const next = change(current);
    // Optional form fields may be undefined, which Firestore does not store.
    transaction.set(ref, { items: JSON.parse(JSON.stringify(next)) });
  });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [catalogStatus, setCatalogStatus] = useState<StoreContextType['catalogStatus']>('loading');
  const [stock, setStock] = useState<Record<string, number>>({});
  const [inventoryStatus, setInventoryStatus] = useState<StoreContextType['inventoryStatus']>('loading');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [categoryStatus, setCategoryStatus] = useState<StoreContextType['categoryStatus']>('loading');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [storeConfig, setStoreConfig] = useState<SiteConfig>(DEFAULT_CONFIG);
  const [configReady, setConfigReady] = useState(false);
  const [accessStatus, setAccessStatus] = useState<AccessStatus>('checking');
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('jopi_cart');
      if (saved) setCart(JSON.parse(saved));
      localStorage.removeItem('jopi_admin_logged');
      localStorage.removeItem('jopi_admin_user');
    } catch {
      setCart([]);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    const app = getFirebaseApp();
    if (!app) { setCatalogStatus('error'); setCategoryStatus('error'); setConfigReady(true); return; }
    const subscriptions = [
      onSnapshot(collection(getFirestore(app), 'inventory'), {includeMetadataChanges:true}, snapshot => {
        if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) {
          setStock(Object.fromEntries(snapshot.docs.map(item => [item.id, item.data().quantity])));
          setInventoryStatus('ready');
        }
      }, () => { setStock({}); setInventoryStatus('error'); }),
      watchCatalog(getFirestore(app), items => {
        setProducts(items);
        setCatalogStatus('ready');
      }, () => setCatalogStatus('error')),
      onSnapshot(storeDocument('categories'), { includeMetadataChanges: true }, snap => {
        setCategories(snap.data()?.items ?? initialCategories);
        if (!snap.metadata.fromCache) setCategoryStatus('ready');
      }, () => setCategoryStatus('error')),
      onSnapshot(storeDocument('settings'), { includeMetadataChanges: true }, snap => {
        if (snap.metadata.fromCache) return;
        setStoreConfig({ ...DEFAULT_CONFIG, ...snap.data() });
        setConfigReady(true);
      }, () => setConfigReady(true)),
    ];
    return () => subscriptions.forEach(stop => stop());
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) { setAccessStatus('unavailable'); return; }
    let stopRole: (() => void) | undefined;
    let generation = 0;
    const stopAuth = onIdTokenChanged(auth, user => {
      const current = ++generation;
      stopRole?.();
      setAdminUser(null);
      if (!user?.email) { setAccessStatus('signedOut'); return; }
      setAccessStatus('checking');
      const email = user.email;
      const role = doc(getFirestore(auth.app), 'jopiAdmins', email.toLowerCase());
      stopRole = onSnapshot(role, { includeMetadataChanges: true }, snapshot => {
        if (current !== generation) return;
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites || snapshot.data()?.enabled !== true) {
          setAdminUser(null);
          setAccessStatus(snapshot.metadata.fromCache ? 'unavailable' : 'denied');
          return;
        }
        setAdminUser({ email, name: user.displayName || email, picture: user.photoURL || undefined, loginMethod: 'google' });
        setAccessStatus('allowed');
      }, error => {
        if (current !== generation) return;
        setAdminUser(null);
        setAccessStatus(error.code === 'permission-denied' ? 'denied' : 'unavailable');
      });
    });
    return () => { generation++; stopRole?.(); stopAuth(); };
  }, []);

  const previousCart = React.useRef<CartItem[] | null>(null);
  useEffect(()=>{
    if (!isLoaded) return;
    const before = previousCart.current;
    previousCart.current = cart;
    if (!before) return;
    for (const line of cart) {
      const added = line.quantity - (before.find(i=>i.id===line.id)?.quantity ?? 0);
      if (added > 0) measure('add_to_cart',{currency:'BRL',value:Math.round(line.unitPrice*100)*added/100,items:[metricItem(line.product,added,line.unitPrice)]});
    }
  },[cart,isLoaded]);

  // Sync cart
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem('jopi_cart', JSON.stringify(cart));
    } catch (err) {
      console.error('Error saving cart', err);
    }
  }, [cart, isLoaded]);

  const addToCart = useCallback((params: AddToCartParams) => {
    const {
      product,
      size,
      quantity = 1,
      customName = '',
      customNumber = '',
      includePatch = false,
    } = params;

    if (!size || !product.sizes.includes(size)) return;
    if (!product.inStock || (product.isReadyDelivery && !stock[product.id])) return;
    let unitPrice = product.price;
    if (customName.trim() || customNumber.trim()) {
      unitPrice += product.customizationPrice ?? 20;
    }
    if (includePatch) {
      unitPrice += product.patchPrice ?? 15;
    }

    const uniqueId = `${product.id}-${size}-${customName}-${customNumber}-${includePatch ? 'patch' : 'nopatch'}`;

    setCart(prev => {
      const reserved = prev.reduce((sum, item) => sum + (item.product.id === product.id ? item.quantity : 0), 0);
      if (product.isReadyDelivery && reserved + quantity > stock[product.id]) return prev;
      const existing = prev.find(item => item.id === uniqueId);
      if ((existing?.quantity ?? 0) + quantity > 99) return prev;
      if (existing) {
        return prev.map(item =>
          item.id === uniqueId ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          id: uniqueId,
          product,
          size,
          quantity,
          customName: customName.trim() || undefined,
          customNumber: customNumber.trim() || undefined,
          includePatch,
          unitPrice,
        },
      ];
    });
  }, [stock]);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart(prev => prev.filter(item => item.id !== cartItemId));
  }, []);

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart(prev =>
      prev.map(item => (item.id === cartItemId ? { ...item, quantity } : item))
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartTotal = cart.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  const updateStoreConfig = (settings: Partial<SiteConfig>) =>
    setDoc(storeDocument('settings'), settings, { merge: true });
  const productChange = (change: CatalogChange) => {
    const db = storeDatabase();
    return runTransaction(db, tx => writeCatalog(db, tx, change));
  };
  const categoryChange = (change: (items: Category[]) => Category[]) => changeList('categories', initialCategories, change);
  const addProduct: StoreContextType['addProduct'] = async data => {
    const now = new Date().toISOString();
    const product = { ...data, ...(data.featured ? { featuredAt: now } : {}), id: crypto.randomUUID(), createdAt: now, updatedAt: now };
    await productChange(items => [storeProduct(applyPreorderRules(product)), ...items]);
  };
  const updateProduct: StoreContextType['updateProduct'] = (id, changes) => productChange(items => {
    if (!items.some(item => item.id === id)) throw new Error('Camisa excluída.');
    return items.map(item => {
      if (item.id !== id) return item;
      const timestamp = new Date().toISOString();
      return storeProduct(applyPreorderRules({ ...readProduct(item), ...changes,
        ...(changes.featured === true && !item.featured && item.f == null ? { featuredAt: timestamp } : {}),
        updatedAt: timestamp }));
    });
  });
  const deleteProduct = (id: string) => productChange(items => items.filter(item => item.id !== id));
  const resetToDefaultProducts = () => productChange(() => sampleProducts);
  const addCategory: StoreContextType['addCategory'] = data => categoryChange(items => {
    if (items.some(item => item.id === data.slug || item.slug === data.slug)) throw new Error('Categoria existente.');
    return [...items, { ...data, id: data.slug }];
  });
  const updateCategory: StoreContextType['updateCategory'] = (id, changes) => categoryChange(items => {
    if (!items.some(item => item.id === id)) throw new Error('Categoria excluída.');
    return items.map(item => item.id === id ? { ...item, ...changes } : item);
  });
  const deleteCategory = (id: string) => categoryChange(items => items.filter(item => item.id !== id));
  const resetToDefaultCategories = () => categoryChange(() => initialCategories);

  return (
    <StoreContext.Provider
      value={{
        stock,
        inventoryStatus,
        setStockQuantity: async (id, expected, quantity) => {
          if (!Number.isSafeInteger(quantity) || quantity < 0) throw new Error('Informe uma quantidade inteira válida.');
          const db = storeDatabase();
          const ref = doc(db, 'inventory', id);
          await runTransaction(db, async transaction => {
            const current = await transaction.get(ref);
            if ((current.data()?.quantity ?? 0) !== expected) throw new Error('O saldo mudou. Confira a quantidade atual e tente novamente.');
            transaction.set(ref, { quantity });
          });
        },
        catalogStatus,
        products,
        categories,
        categoryStatus,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartCount,
        storeConfig,
        configReady,
        updateStoreConfig,
        isAdmin: accessStatus === 'allowed',
        accessStatus,
        adminUser,
        logout: signOutFirebase,
        searchQuery,
        setSearchQuery,
        addProduct,
        updateProduct,
        updateProducts: (ids, changes) => productChange(items => bulkUpdate(items, ids, changes)),
        deleteProduct,
        resetToDefaultProducts,
        addCategory,
        updateCategory,
        deleteCategory,
        resetToDefaultCategories,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
