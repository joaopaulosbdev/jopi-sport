import { increment, collection, doc, getDocFromServer, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore';
import { getCustomerAuth } from './customerAuth';
import { getFirebaseApp } from './firebase';
import { newOrderNumber } from './orderNumber';
import { catalogPosition } from './catalogPages';
import type { CartItem, Product } from '@/types';

export const statuses = ['Processando', 'Pago', 'Em separação', 'Enviado', 'Entregue', 'Cancelado'] as const;
export type OrderStatus = typeof statuses[number];

export function orderProgress(status: OrderStatus | 'Recebido', paymentState?: string): OrderStatus {
  if (status === 'Recebido' || status === 'Processando') {
    return paymentState === 'Pago' ? 'Pago' : 'Processando';
  }
  return status;
}
export type Payment = 'Pix' | 'Cartao';
export interface OrderShipping { name: string; cents: number; days: number | null; importFeeCents?: number }
const minDays = 30;
const maxDays = 60;
export const PREORDER_TERM = `Entrega em ${minDays} a ${maxDays} dias corridos. Sua camisa pode chegar antes.`;
export const PREORDER_FEE_INFO = 'Taxa de importação de R$ 49,90 por pedido de 1 ou 2 camisas. A partir de 3, você fica isento.';
export const PREORDER_TERMS = 'Frete grátis para todo o Brasil. ' + PREORDER_FEE_INFO;

export function preorderWindow(today = new Date()) {
  const [day, month, year] = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Maceio', day: 'numeric', month: 'numeric', year: 'numeric',
  }).format(today).split('/').map(Number);
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function arrival(days: number) {
    const date = new Date(Date.UTC(year, month - 1, day + days));
    return `${date.getUTCDate()}/${months[date.getUTCMonth()]}`;
  }
  return `Chega entre ${arrival(minDays)} e ${arrival(maxDays)}`;
}
export const MIXED_CART = 'Camisas à pronta entrega e sob encomenda têm prazos diferentes. Para continuar, mantenha apenas uma modalidade na sacola e faça o outro pedido separadamente.';
export function preorderShipping(quantity: number): OrderShipping {
  return { name: 'Sob encomenda', cents: 0, days: null, importFeeCents: quantity < 3 ? 4990 : 0 };
}
export interface Delivery { cpf?: string; name: string; phone: string; city: string; address: string; cep: string }
export interface OrderLine {
  catalogIndex: number; catalogPage?: string; productId: string; name: string; size: string; quantity: number;
  unitCents: number; customName: string; customNumber: string; includePatch: boolean;
}
export const money = (cents: number) => (cents / 100).toLocaleString('pt-BR', {style:'currency', currency:'BRL'});

export const FREE_SHIPPING_QUANTITY = 3;

export function orderAmounts(lines: Pick<OrderLine,'quantity'|'unitCents'>[], payment: Payment, coupon: string, shippingPolicy: 1 | 2 | 3 | 4 = 2, couponPercent = coupon === 'JOPI10' ? 10 : 0, discountPolicy: 0 | 1 | 2 = 2) {
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitCents, 0);
  const quantity = lines.reduce((sum, line) => sum + line.quantity, 0);
  const pix = payment === 'Pix' ? 5 : 0;
  // Pedidos anteriores à regra sequencial preservam o desconto original.
  const legacyPercent = discountPolicy === 1 ? Math.min(99, couponPercent + pix) : Math.max(couponPercent, pix);
  const pixDiscount = Math.round(subtotal * pix / 100);
  const couponDiscount = Math.round((subtotal - pixDiscount) * couponPercent / 100);
  const discount = discountPolicy === 2 ? pixDiscount + couponDiscount : Math.round(subtotal * legacyPercent / 100);
  const freeShipping = shippingPolicy === 1 ? quantity >= 2 || subtotal >= 24900 : shippingPolicy === 4 || quantity >= FREE_SHIPPING_QUANTITY;
  return { quantity, subtotal, pixDiscount, couponDiscount, discount, total: subtotal - discount, freeShipping };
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
    if (!p?.inStock || !p.sizes.includes(item.size)) throw new Error('Remova o item indisponível da sacola: ' + item.product.name);
    if (p.isReadyDelivery !== cart[0].product.isReadyDelivery) throw new Error(MIXED_CART);
    const customName = (item.customName || '').trim(), customNumber = (item.customNumber || '').trim();
    const personalized = Boolean(customName || customNumber);
    if ((personalized && p.hasCustomizationOption === false) || (item.includePatch && (p.hasPatchOption === false || p.hasCustomizationOption === false))) throw new Error('Revise a personalização de ' + p.name);
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) throw new Error('Use de 1 a 99 unidades por item.');
    const unitCents = Math.round(p.price*100) + (personalized ? Math.round((p.customizationPrice ?? 20)*100) : 0) + (item.includePatch ? Math.round((p.patchPrice ?? 15)*100) : 0);
    return { ...(catalogPosition(p) ?? { catalogIndex }), productId:p.id, name:p.name, size:item.size, quantity:item.quantity,
      unitCents, customName, customNumber, includePatch:Boolean(item.includePatch) };
  });
}

export async function placeOrder(lines: OrderLine[], delivery: Delivery, payment: Payment, coupon: string, shipping: OrderShipping, couponPercent: number, campaign: string) {
  if (lines.length > 6) throw new Error('Cada pedido aceita até 6 itens diferentes na sacola. Divida a compra em dois pedidos.');
  const auth = getCustomerAuth();
  await auth?.authStateReady();
  const customerUid = auth?.currentUser?.emailVerified ? auth.currentUser.uid : undefined;
  if (!customerUid) throw new Error('Entre na sua conta e cadastre um endereço para finalizar o pedido.');
  const db = customerUid && auth ? getFirestore(auth.app) : orderDatabase();
  let units = 0;
  const cumulativeUnits = lines.map(line => (units += line.quantity));
  const preorder = shipping.name === 'Sob encomenda';
  if (preorder) shipping = preorderShipping(units);
  const { cpf, ...shippingAddress } = delivery;
  const request = [delivery, payment, coupon, lines, customerUid, shipping];
  if (coupon) request.push(couponPercent.toString(), campaign);
  const bytes = new TextEncoder().encode(JSON.stringify(request));
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2,'0')).join('');
  const key = 'jopi_pending_' + hash;
  const pending = localStorage.getItem(key);
  const [previousId, previousAttempt] = (pending ?? '').split(':');
  const legacy = /^[a-f0-9-]{36}$/.test(previousId);
  const attemptId = previousAttempt || crypto.randomUUID();
  let id = previousId || newOrderNumber();
  for (let tries = 0; tries < 5; tries++) {
    localStorage.setItem(key, legacy ? id : id + ':' + attemptId);
    const matchesAttempt = await reserveOrder(id, legacy ? undefined : attemptId);
    if (matchesAttempt) return {id, pendingKey:key};
    id = newOrderNumber();
  }
  throw new Error('Não foi possível gerar o número do pedido. Tente novamente.');

  async function reserveOrder(id: string, attempt: string | undefined) {
    const receipt = doc(db,'orderReceipts',id);
    const order = doc(db,'orders',id);
    try {
      return await runTransaction(db, async transaction => {
        const prior = await transaction.get(receipt);
        if (prior.exists()) return prior.data().attempt === attempt;
        if (coupon) {
          const current = (await transaction.get(doc(db, 'coupons', coupon))).data();
          if (!current?.active || current.percent !== couponPercent || !campaign || current.campaign !== campaign) {
            throw new Error('O cupom mudou ou não está mais disponível. Remova ou reaplique o código e confira o total.');
          }
        }
        const groups = new Map<string, number[]>();
        lines.forEach((line, index) => {
          if (preorder) {
            transaction.set(doc(collection(order, 'items'), String(index)), {
              ...line, unitsThroughLine: cumulativeUnits[index],
            });
            return;
          }
          const group = groups.get(line.productId) ?? [];
          group.push(index);
          groups.set(line.productId, group);
        });
        const inventory = await Promise.all([...groups].map(async ([productId, indexes]) => {
          const ref = doc(db, 'inventory', productId);
          const snapshot = await transaction.get(ref);
          return { ref, indexes, quantity: snapshot.data()?.quantity ?? 0 };
        }));
        for (const entry of inventory) {
          let remaining = entry.quantity;
          entry.indexes.forEach((index, position) => {
            const line = lines[index];
            const stockBefore = remaining;
            remaining -= line.quantity;
            if (remaining < 0) throw new Error('Estoque insuficiente para ' + line.name + '. Ajuste a sacola.');
            transaction.set(doc(collection(order, 'items'), String(index)), {
              ...line, stockBefore, stockAfter: remaining, unitsThroughLine: cumulativeUnits[index],
              previousLine: position === 0 ? '' : String(entry.indexes[position - 1]),
              nextLine: position === entry.indexes.length - 1 ? '' : String(entry.indexes[position + 1]),
            });
          });
          transaction.update(entry.ref, {
            quantity: remaining, orderId: id, firstLine: String(entry.indexes[0]), lastLine: String(entry.indexes.at(-1)),
          });
        }
        if (coupon && customerUid) {
          transaction.set(doc(db, 'couponUsage', campaign), {
            orderId: id, delta: 1, total: increment(1), clients: { [customerUid]: increment(1) },
          }, { merge: true });
        }
        if (cpf) transaction.set(doc(db, 'orderCpfs', id), { cpf });
        transaction.set(order, {
          delivery: shippingAddress, ...(cpf ? { hasDeliveryCpf: true } : {}), payment, coupon, ...(coupon ? { couponPercent, campaign, discountPolicy: 2 } : {}), shippingPolicy: preorder ? 4 : 3, shipping, units, lineCount: lines.length, status: 'Processando', paymentState: 'Aguardando pagamento', createdAt: serverTimestamp(),
          ...(customerUid ? { customerUid } : {}),
        });
        transaction.set(receipt,{createdAt:serverTimestamp(), ...(attempt ? {attempt} : {})});
        return true;
      });
    }
    catch (error) {
      const prior = await getDocFromServer(receipt);
      if (!prior.exists()) {
        if (coupon && error instanceof Error && 'code' in error && error.code === 'permission-denied') {
          throw new Error('Confira o cupom. Ele pode ter vencido ou atingido o limite de usos geral ou da sua conta.');
        }
        throw error;
      }
      return prior.data().attempt === attempt;
    }
  }
}
