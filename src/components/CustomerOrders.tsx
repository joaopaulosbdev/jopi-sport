"use client";

import { useEffect, useState } from 'react';
import { collection, getDocsFromServer, getFirestore, onSnapshot, query, where, type Timestamp } from 'firebase/firestore';
import { getCustomerAuth } from '@/lib/customerAuth';
import { PREORDER_TERM, preorderWindow, orderProgress, money, orderAmounts, type OrderLine, type Delivery, type Payment, type OrderStatus, type OrderShipping } from '@/lib/orders';
import { paymentLink } from '@/lib/paymentLink';
import { useExpiredReservations } from '@/lib/useExpiredReservations';
import { displayOrderNumber } from '@/lib/orderNumber';

type CustomerOrder = { id: string; paymentState?: string; paidAt?: Timestamp; trackingCode?: string; delivery: Delivery; payment: Payment; campaign?: string; discountPolicy?: 2; customerUid?: string; couponPercent?: number; coupon: string; shippingPolicy?: 1|2|3|4; status: OrderStatus; shipping?: OrderShipping; createdAt: Timestamp };

function DeliveryEstimate({ order }: { order: CustomerOrder }) {
  if (order.shippingPolicy !== 4 || order.status === 'Cancelado') return null;
  const paid = order.paymentState === 'Pago';
  const confirmed = paid && order.paidAt?.toDate();
  return (
    <div className="mt-3 border-l-4 border-[#FF48BC] bg-[#321626] px-3 py-2 text-sm text-[#FFE1F3]">
      <strong className="text-[#FF91D5]">Previsão de entrega</strong>
      {confirmed ? <>
        <p className="mt-1 font-semibold">{preorderWindow(confirmed)}</p>
        <p className="mt-1 text-xs">Pagamento confirmado em {confirmed.toLocaleDateString('pt-BR', { timeZone: 'America/Maceio' })}.</p>
      </> : <p className="mt-1">{PREORDER_TERM}{!paid && ' As datas serão exibidas após a confirmação do pagamento.'}</p>}
    </div>
  );
}

function PurchaseDetails({order}: {order: CustomerOrder}) {
  const [lines,setLines] = useState<OrderLine[]>();
  const [failed,setFailed] = useState(false);
  async function load() {
    const auth = getCustomerAuth();
    if (!auth || lines) return;
    setFailed(false);
    try {
      const result = await getDocsFromServer(collection(getFirestore(auth.app),'orders',order.id,'items'));
      setLines(result.docs.map(d=>d.data() as OrderLine));
    } catch { setFailed(true); }
  }
  const amounts = lines && orderAmounts(lines,order.payment,order.coupon,order.shippingPolicy ?? 1,order.couponPercent,order.discountPolicy ?? (order.campaign ? 1 : 0));
  const freight = order.shipping?.cents ?? (amounts?.freeShipping ? 0 : undefined);
  return <details className="mt-3 border-t border-neutral-700 pt-3" onToggle={e=>{if(e.currentTarget.open) void load();}}>
    <summary className="cursor-pointer font-semibold">Detalhes da compra</summary>
    <div className="mt-3 space-y-3 text-sm">
      <p><strong>Endereço da entrega</strong><br/>{order.delivery.address}<br/>{order.delivery.city} · CEP {order.delivery.cep}</p>
      {lines && amounts ? <>
        <ul className="divide-y divide-neutral-700">{lines.map((line,i)=><li key={i} className="py-2">{line.quantity} × {line.name} · tamanho {line.size} · {money(line.unitCents)} cada
          {(line.customName || line.customNumber) && <p>{line.customName} {line.customNumber}</p>}{line.includePatch && <p>Com patch</p>}</li>)}</ul>
        <p>Produtos · {money(amounts.subtotal)}<br/>Desconto · {money(amounts.discount)}<br/>Frete · {freight === undefined ? 'A combinar' : freight === 0 ? 'Grátis' : money(freight)}</p>
        {order.shippingPolicy === 4 && <p>Taxa de importação · {order.shipping?.importFeeCents ? money(order.shipping.importFeeCents) : "Isenta"}</p>}
        <p className="font-bold">{freight === undefined ? 'Total sem frete' : 'Total'} · {money(amounts.total + (order.shipping?.importFeeCents ?? 0) + (freight ?? 0))}</p>
      </> : failed ? <button onClick={load}>Falha ao carregar itens. Tentar novamente</button> : <p>Carregando itens…</p>}
    </div>
  </details>;
}
export default function CustomerOrders({ uid }: { uid: string }) {
  const [payError,setPayError] = useState('');
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  useExpiredReservations(orders);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const expirations = orders?.filter(order => order.paymentState === 'Aguardando pagamento' && order.status !== 'Cancelado')
      .map(order => order.createdAt.toMillis() + 3600000).filter(end => end > now);
    if (!expirations?.length) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(1, Math.min(...expirations) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [orders, now]);
  const [error, setError] = useState(false);

  useEffect(() => {
    const auth = getCustomerAuth();
    if (!auth) return;
    const ownOrders = query(collection(getFirestore(auth.app), 'orders'), where('customerUid', '==', uid));
    return onSnapshot(ownOrders, { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      setOrders(snapshot.docs.map(order => ({ ...order.data(), status:orderProgress(order.data().status, order.data().paymentState), id: order.id } as CustomerOrder))
        .sort((first, second) => second.createdAt.toMillis() - first.createdAt.toMillis()));
    }, () => setError(true));
  }, [uid]);

  if (error) return <p role="alert">Não foi possível carregar seus pedidos. Abra a aba novamente para tentar.</p>;
  if (!orders) return <p role="status">Carregando pedidos…</p>;
  if (!orders.length) return <p>Você ainda não tem pedidos nesta conta.</p>;
  return (
    <ul className="space-y-3">
      {payError && <li role="alert">{payError}</li>}
      {orders.map(order => (
        <li key={order.id} className="rounded border border-neutral-600 p-3">
          <div className="flex flex-wrap justify-between gap-2">
            <span>{order.createdAt.toDate().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</span>
            <strong className="text-[#FFD900]">{order.status}</strong>
          </div>
          <p className="mt-2 break-words font-mono text-sm text-white">Pedido {displayOrderNumber(order.id)}</p>
          {order.paymentState && <p className="mt-2">Pagamento · {order.paymentState}
            {order.paymentState === 'Aguardando pagamento' && order.status !== 'Cancelado' && now >= order.createdAt.toMillis() + 3600000 && <span> · Prazo encerrado. Aguardando atualização do pedido.</span>}
            {order.paymentState === 'Aguardando pagamento' && order.status !== 'Cancelado' && now < order.createdAt.toMillis() + 3600000 && <button className="ml-3 underline text-[#FFD900]" onClick={async()=>{try {window.location.assign(await paymentLink(order.id));} catch {setPayError('Não foi possível abrir o pagamento. Confira o prazo com a loja.');}}}>Pagar pedido</button>}</p>}
          {order.status === 'Cancelado' && order.paymentState === 'Pago' && <p>Seu pagamento foi confirmado. Entre em contato com a loja para combinar o envio ou o estorno.</p>}
          {order.shipping && <p className="mt-2 text-sm">Entrega: {order.shipping.name} · {order.shipping.cents ? money(order.shipping.cents) : 'grátis'}
            {order.shipping.days != null && ' · ' + order.shipping.days + ' dias úteis'}</p>}
          <DeliveryEstimate order={order} />
          {order.trackingCode && <div className="mt-3 text-sm"><p>Rastreio · {order.trackingCode}</p>
            {order.shipping?.name === 'Jadlog' ?
              <a className="font-bold text-[#FFD900] underline" target="_blank" rel="noopener noreferrer" href="https://www.jadlog.com.br/siteInstitucional/tracking.jad">Rastrear na Jadlog com o código acima</a> :
              <a className="font-bold text-[#FFD900] underline" target="_blank" rel="noopener noreferrer" href={'https://rastreamento.correios.com.br/app/index.php?objetos='+encodeURIComponent(order.trackingCode)}>Rastrear pedido</a>}</div>}
          <PurchaseDetails order={order}/>
        </li>
      ))}
    </ul>
  );
}
