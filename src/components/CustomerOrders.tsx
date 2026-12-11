"use client";

import { useEffect, useState } from 'react';
import { collection, getFirestore, onSnapshot, query, where, type Timestamp } from 'firebase/firestore';
import { getCustomerAuth } from '@/lib/customerAuth';
import { money, type OrderStatus, type OrderShipping } from '@/lib/orders';
import { displayOrderNumber } from '@/lib/orderNumber';

type CustomerOrder = { id: string; status: OrderStatus; shipping?: OrderShipping; createdAt: Timestamp };

export default function CustomerOrders({ uid }: { uid: string }) {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const auth = getCustomerAuth();
    if (!auth) return;
    const ownOrders = query(collection(getFirestore(auth.app), 'orders'), where('customerUid', '==', uid));
    return onSnapshot(ownOrders, { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      setOrders(snapshot.docs.map(order => ({ ...order.data(), id: order.id } as CustomerOrder))
        .sort((first, second) => second.createdAt.toMillis() - first.createdAt.toMillis()));
    }, () => setError(true));
  }, [uid]);

  if (error) return <p role="alert">Não foi possível carregar seus pedidos. Abra a aba novamente para tentar.</p>;
  if (!orders) return <p role="status">Carregando pedidos…</p>;
  if (!orders.length) return <p>Você ainda não tem pedidos nesta conta.</p>;
  return (
    <ul className="space-y-3">
      {orders.map(order => (
        <li key={order.id} className="rounded border border-neutral-600 p-3">
          <div className="flex flex-wrap justify-between gap-2">
            <span>{order.createdAt.toDate().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</span>
            <strong className="text-[#FFD900]">{order.status}</strong>
          </div>
          <p className="mt-2 break-words font-mono text-sm text-white">Pedido {displayOrderNumber(order.id)}</p>
          {order.shipping && <p className="mt-2 text-sm">Entrega: {order.shipping.name} · {order.shipping.cents ? money(order.shipping.cents) : 'grátis'}
            {order.shipping.days != null && ' · ' + order.shipping.days + ' dias úteis'}</p>}
        </li>
      ))}
    </ul>
  );
}
