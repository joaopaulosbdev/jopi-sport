'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Product, CartItem, StoreConfig, Category, AdminUser } from '@/types';
import { sampleProducts } from '@/data/sample-products';
import { initialCategories } from '@/data/categories';
import { getFirebaseApp, getFirebaseAuth, signOutFirebase } from '@/lib/firebase';
import { onIdTokenChanged } from 'firebase/auth';
import { doc, getFirestore, onSnapshot, runTransaction, setDoc } from 'firebase/firestore';

interface AddToCartParams {
  product: Product;
  size: string;
  quantity?: number;
  customName?: string;
  customNumber?: string;
  includePatch?: boolean;
}

interface StoreContextType {
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  addToCart: (params: AddToCartParams) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  storeConfig: StoreConfig;
  updateStoreConfig: (newConfig: Partial<StoreConfig>) => Promise<void>;
  isAdmin: boolean;
  accessStatus: AccessStatus;
  adminUser: AdminUser | null;
  logout: () => void;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  resetToDefaultProducts: () => Promise<void>;
  addCategory: (cat: Omit<Category, 'id'>) => Promise<void>;
  updateCategory: (id: string, cat: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  resetToDefaultCategories: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const DEFAULT_CONFIG: StoreConfig = {
  storeName: 'Jopi Sport Shop',
  whatsappNumber: '5582988630287',
  instagram: '@jopisportshop',
  bannerText: 'FRETE GRÁTIS A PARTIR DE 2 CAMISAS • FAÇA SEU PEDIDO NO SITE • PARCELE NO PIX OU CARTÃO',
  pixKey: 'pix@jopisportshop.com.br',
  addressNotice: 'Enviamos para todo o Brasil com código de rastreamento Correios',
};


type AccessStatus = 'checking' | 'signedOut' | 'denied' | 'unavailable' | 'allowed';

function storeDocument(section: string) {
  const app = getFirebaseApp();
  if (!app) throw new Error('Firebase indisponível.');
  return doc(getFirestore(app), 'jopiStore', section);
}

async function changeList<T extends { id: string }>(
  section: string, defaults: T[], change: (items: T[]) => T[]
) {
  const ref = storeDocument(section);
  await runTransaction(ref.firestore, async transaction => {
    const snapshot = await transaction.get(ref);
    const current: T[] = snapshot.exists() ? snapshot.data().items : defaults;
    // Optional form fields may be undefined, which Firestore does not store.
    transaction.set(ref, { items: JSON.parse(JSON.stringify(change(current))) });
  });
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(sampleProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_CONFIG);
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
    if (!app) return;
    const subscriptions = [
      onSnapshot(storeDocument('products'), snap => setProducts(snap.data()?.items ?? sampleProducts)),
      onSnapshot(storeDocument('categories'), snap => setCategories(snap.data()?.items ?? initialCategories)),
      onSnapshot(storeDocument('settings'), snap => setStoreConfig({ ...DEFAULT_CONFIG, ...snap.data() })),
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

    if (!product.isReadyDelivery || !product.inStock) return;
    let unitPrice = product.price;
    if (customName.trim() || customNumber.trim()) {
      unitPrice += product.customizationPrice ?? 20;
    }
    if (includePatch) {
      unitPrice += product.patchPrice ?? 15;
    }

    const uniqueId = `${product.id}-${size}-${customName}-${customNumber}-${includePatch ? 'patch' : 'nopatch'}`;

    setCart(prev => {
      const existing = prev.find(item => item.id === uniqueId);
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
  }, []);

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

  const updateStoreConfig = (settings: Partial<StoreConfig>) =>
    setDoc(storeDocument('settings'), settings, { merge: true });
  const productChange = (change: (items: Product[]) => Product[]) => changeList('products', sampleProducts, change);
  const categoryChange = (change: (items: Category[]) => Category[]) => changeList('categories', initialCategories, change);
  const addProduct: StoreContextType['addProduct'] = async data => {
    const now = new Date().toISOString();
    const product = { ...data, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
    await productChange(items => [product, ...items]);
  };
  const updateProduct: StoreContextType['updateProduct'] = (id, changes) => productChange(items => {
    if (!items.some(item => item.id === id)) throw new Error('Camisa excluída.');
    return items.map(item => item.id === id ? { ...item, ...changes, updatedAt: new Date().toISOString() } : item);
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
        products,
        categories,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartCount,
        storeConfig,
        updateStoreConfig,
        isAdmin: accessStatus === 'allowed',
        accessStatus,
        adminUser,
        logout: signOutFirebase,
        searchQuery,
        setSearchQuery,
        addProduct,
        updateProduct,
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
