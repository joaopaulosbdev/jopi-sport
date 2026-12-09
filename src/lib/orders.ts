import { collection, doc, getDocFromServer, getFirestore, serverTimestamp, writeBatch } from 'firebase/firestore';
import { getFirebaseApp } from './firebase';
import type { CartItem, Product } from '@/types';

export const statuses = ['Recebido', 'Em separação', 'Enviado', 'Entregue', 'Cancelado'] as const;
export type OrderStatus = typeof statuses[number];
export type Payment = 'Pix' | 'Cartao';
export interface Delivery { name: string; phone: string; city: string; address: string; cep: string }
export interface OrderLine {
  catalogIndex: number; productId: string; name: string; size: string; quantity: number;
  unitCents: number; customName: string; customNumber: string; includePatch: boolean;
}
export const money = (cents: number) => (cents / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});

export const FREE_SHIPPING_QUANTITY = 4;

export function orderAmounts(lines: Pick<OrderLine,'quantity'|'unitCents'>[], payment: Payment, coupon: string, shippingPolicy: 1 | 2 = 2) {
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitCents, 0);
  const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const discount = Math.round(subtotal * (coupon === 'JOPI10' ? 10 : payment === 'Pix' ? 5 : 0) / 100);
  const freeShipping = shippingPolicy === 1 ? quantity >= 2 || subtotal >= 24900 : quantity >= FREE_SHIPPING_QUANTITY;
  return { quantity, subtotal, discount, total: subtotal - discount, freeShipping };
}

export function orderDatabase() {
  const app = getFirebaseApp();
  if (!app) throw new Error('O serviço de pedidos está indisponível.');
  return getFirestore(app);
}

export function prepareLines(cart: CartItem[], catalog: Product[]): OrderLine[] {
  if (!cart.length || cart.length > 498) throw new Error('Confira a quantidade de itens na sacola.');
  return cart.map(item => {
    const catalogIndex = catalog.findIndex(p => p.id === item.product.id);
    const p = catalog[catalogIndex];
    if (!p?.isReadyDelivery || !p.inStock || !p.sizes.includes(item.size)) throw new Error('Remova o item indisponível para pronta entrega: ' + item.product.name);
    const customName = (item.customName || '').trim(), customNumber = (item.customNumber || '').trim();
    const personalized = Boolean(customName || customNumber);
    if ((personalized && p.hasCustomizationOption === false) || (item.includePatch && p.hasPatchOption === false)) throw new Error('Revise a personalização de ' + p.name);
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) throw new Error('Use de 1 a 99 unidades por item.');
    const unitCents = Math.round(p.price*100) + (personalized ? Math.round((p.customizationPrice ?? 20)*100) : 0) + (item.includePatch ? Math.round((p.patchPrice ?? 15)*100) : 0);
    return { catalogIndex, productId:p.id, name:p.name, size:item.size, quantity:item.quantity,
      unitCents, customName, customNumber, includePatch:Boolean(item.includePatch) };
  });
}

export async function placeOrder(lines: OrderLine[], delivery: Delivery, payment: Payment, coupon: string) {
  const db = orderDatabase();
  const bytes = new TextEncoder().encode(JSON.stringify([delivery,payment,coupon,lines]));
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2,'0')).join('');
  const key = 'jopi_pending_' + hash;
  const id = localStorage.getItem(key) || crypto.randomUUID();
  localStorage.setItem(key,id);
  const receipt = doc(db,'orderReceipts',id);
  if (!(await getDocFromServer(receipt)).exists()) {
    const order = doc(db,'orders',id);
    const batch = writeBatch(db);
    batch.set(order,{delivery,payment,coupon,shippingPolicy:2,status:'Recebido',createdAt:serverTimestamp()});
    batch.set(receipt,{createdAt:serverTimestamp()});
    lines.forEach((line,index) => batch.set(doc(collection(order,'items'),String(index)), line));
    try { await batch.commit(); }
    catch (error) { if (!(await getDocFromServer(receipt)).exists()) throw error; }
  }
  return {id, pendingKey:key};
}
