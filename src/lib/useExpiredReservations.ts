import { useEffect } from 'react';
import { collection, doc, getDocsFromServer, increment, writeBatch, type Timestamp } from 'firebase/firestore';
import { orderDatabase } from './orders';

type Reservation = { shippingPolicy?: number; campaign?: string; customerUid?: string; id: string; status: string; paymentState?: string; createdAt: Timestamp };
const hour = 60 * 60 * 1000;

async function release({id, campaign, customerUid, shippingPolicy}: Reservation) {
  const db = orderDatabase();
  const order = doc(db, 'orders', id);
  const lines = shippingPolicy === 4 ? [] : (await getDocsFromServer(collection(order, 'items'))).docs;
  const products = new Map<string, { quantity: number; first: number; last: number }>();
  for (const line of lines) {
    const { productId, quantity } = line.data();
    const index = Number(line.id);
    const group = products.get(productId) ?? { quantity: 0, first: index, last: index };
    group.quantity += quantity;
    group.first = Math.min(group.first, index);
    group.last = Math.max(group.last, index);
    products.set(productId, group);
  }
  const batch = writeBatch(db);
  for (const [productId, group] of products) {
    batch.update(doc(db, 'inventory', productId), {
      quantity: increment(group.quantity), firstLine: String(group.first),
      lastLine: String(group.last), orderId: 'refund-' + id,
    });
  }
  if (campaign && customerUid) {
    batch.set(doc(db, 'couponUsage', campaign), {
      orderId: id, delta: -1, total: increment(-1), clients: { [customerUid]: increment(-1) },
    }, { merge: true });
  }
  batch.update(order, { status: 'Cancelado', paymentState: 'Prazo encerrado' });
  await batch.commit();
}

export function useExpiredReservations(orders: Reservation[] | null) {
  useEffect(() => {
    const pending = orders?.filter(o => o.status === 'Processando' && o.paymentState === 'Aguardando pagamento');
    if (!pending?.length) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      const now = Date.now();
      const due = pending!.filter(o => o.createdAt.toMillis() + hour <= now);
      // The server checks the deadline and rejects concurrent or repeated refunds.
      await Promise.allSettled(due.map(o => release(o)));
      if (!stopped) timer = setTimeout(check, 60000);
    }
    timer = setTimeout(check, Math.max(0, Math.min(...pending.map(o => o.createdAt.toMillis() + hour - Date.now()), hour)));
    return () => { stopped = true; clearTimeout(timer); };
  }, [orders]);
}
