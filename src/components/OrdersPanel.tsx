'use client';

import { useEffect, useState } from 'react';
import { collection, doc, getDocFromServer, getDocsFromServer, onSnapshot, orderBy, query, Timestamp, updateDoc } from 'firebase/firestore';
import { PREORDER_TERM, orderProgress, money, orderAmounts, orderDatabase, statuses } from '@/lib/orders';
import type { Delivery, OrderLine, OrderShipping, OrderStatus, Payment } from '@/lib/orders';
import { formatCpf } from '@/lib/cpf';
import { useExpiredReservations } from '@/lib/useExpiredReservations';
import { displayOrderNumber } from '@/lib/orderNumber';

interface Order { hasDeliveryCpf?: boolean; paymentState?: string; trackingCode?: string; archived?: boolean; shippingPolicy?: 2 | 3 | 4; shipping?: OrderShipping; id: string; delivery: Delivery; createdAt: Timestamp; status: OrderStatus; payment: Payment; campaign?: string; discountPolicy?: 2; customerUid?: string; couponPercent?: number; coupon: string }

function DeliveryCpf({ id, legacy }: { id: string; legacy?: string }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!value) return;
    const hide = () => setValue('');
    const timer = window.setTimeout(hide, 30000);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('blur', hide);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('blur', hide);
    };
  }, [value]);

  async function reveal() {
    if (value) { setValue(''); return; }
    setBusy(true);
    setFailed(false);
    try {
      const cpf = legacy ?? (await getDocFromServer(doc(orderDatabase(), 'orderCpfs', id))).data()?.cpf;
      if (typeof cpf !== 'string' || !/^\d{11}$/.test(cpf)) throw new Error();
      if (!document.hidden && document.hasFocus()) setValue(formatCpf(cpf));
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  return <div className="mt-2 print:hidden">
    {value && <span className="mr-2 font-mono">{value}</span>}
    <button type="button" disabled={busy} className="underline" onClick={reveal}>
      {value ? 'Ocultar CPF' : busy ? 'Consultando…' : 'Mostrar CPF para envio'}
    </button>
    {failed && <p role="alert">Não foi possível consultar o CPF. Atualize o pedido e tente novamente.</p>}
  </div>;
}

function OrderDetails({order}: {order:Order}) {
  const jadlog = order.shipping?.name === 'Jadlog';
  const [lines,setLines] = useState<OrderLine[]>([]);
  const [error,setError] = useState('');
  const [tracking,setTracking] = useState(order.trackingCode ?? '');
  const [notice,setNotice] = useState('');
  const [saving,setSaving] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const deadline = order.createdAt.toMillis() + 3600000;
  const [expired, setExpired] = useState(() => Date.now() >= deadline);
  useEffect(() => {
    if (expired || order.paymentState !== 'Aguardando pagamento') return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(timer);
  }, [deadline, expired, order.paymentState]);
  const [copyMessage, setCopyMessage] = useState('');
  useEffect(() => {
    let active = true;
    getDocsFromServer(collection(orderDatabase(),'orders',order.id,'items')).then(snap => {
      if (active) setLines(snap.docs.map(d=>d.data() as OrderLine));
    }).catch(()=>{ if (active) setError('Não foi possível carregar os itens.'); });
    return () => { active=false; };
  },[order.id,attempt]);
  async function changeStatus(status: OrderStatus) {
    setSaving(true);
    setError('');
    try { await updateDoc(doc(orderDatabase(),'orders',order.id), {status}); }
    catch { setError('Não foi possível atualizar o andamento.'); }
    finally { setSaving(false); }
  }
  const {delivery} = order;
  const amounts = orderAmounts(lines,order.payment,order.coupon,order.shippingPolicy ?? 1,order.couponPercent,order.discountPolicy ?? (order.campaign ? 1 : 0));
  return <div className="space-y-4 border-t border-neutral-200 p-4 text-sm">
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="rounded border border-neutral-300 px-3 py-1.5 font-medium" onClick={async () => {
        try {
          await navigator.clipboard.writeText(displayOrderNumber(order.id));
          setCopyMessage('Número copiado.');
        } catch { setCopyMessage('Selecione o número do pedido acima para copiá-lo.'); }
      }}>Copiar número</button>
      <span role="status" className="text-xs text-neutral-600">{copyMessage}</span>
    </div>
    {order.paymentState && <p><strong>Pagamento</strong> · {order.paymentState}{order.paymentState === 'Aguardando pagamento' && expired && ' · Prazo encerrado. Aguardando atualização do pedido.'}</p>}
    {order.status === 'Cancelado' && order.paymentState === 'Pago' && <p role="status">Pagamento confirmado em pedido cancelado. Confira o estoque e combine o envio ou o estorno com o cliente.</p>}
    <div><h3 className="font-bold">Entrega</h3><p>{delivery.name} · {delivery.phone}<br/>{delivery.address}<br/>{delivery.city} · CEP {delivery.cep}</p>
      {(order.hasDeliveryCpf || delivery.cpf) && order.paymentState === 'Pago' && order.status !== 'Cancelado' &&
        <DeliveryCpf key={order.id} id={order.id} legacy={delivery.cpf} />}
    </div>
    {lines.length > 0 ? <>
      <h3 className="font-bold">Itens do pedido</h3>
      <ul className="divide-y">{lines.map((l,i)=><li key={i} className="py-2">{l.quantity} × {l.name} · tamanho {l.size} · {money(l.unitCents)} cada
        {(l.customName || l.customNumber) && <div>Personalização: {l.customName} {l.customNumber}</div>}{l.includePatch && <div>Com patch</div>}</li>)}</ul>
      <p>Subtotal {money(amounts.subtotal)} · Desconto {money(amounts.discount)}{order.coupon && ' (' + order.coupon + ')'}<br/>
      <strong>{order.shipping || amounts.freeShipping ? 'Total' : 'Total sem frete'} {money(amounts.total + (order.shipping?.importFeeCents ?? 0) + (order.shipping?.cents ?? 0))}</strong> · Frete {order.shipping ? (
        <>{order.shipping.name} · {order.shipping.cents ? money(order.shipping.cents) : 'grátis'}{order.shipping.days != null && ' · ' + order.shipping.days + ' dias úteis'}</>
      ) : amounts.freeShipping ? 'grátis' : 'a combinar'}<br/>
      {order.shippingPolicy === 4 && <>{PREORDER_TERM}<br/>Taxa de importação · {order.shipping?.importFeeCents ? money(order.shipping.importFeeCents) : "Isenta"}<br/></>}
      Forma de pagamento solicitada: {order.payment === 'Pix' ? 'Pix' : 'Cartão'}</p>
    </> : !error && <p>Carregando itens…</p>}
    {order.shipping?.name !== 'Entrega local em Maceió' && <form className="space-y-2" onSubmit={async e=>{
      e.preventDefault(); setSaving(true); setNotice('');
      try {
        const changes = tracking ? {trackingCode: tracking, status: 'Enviado'} : {trackingCode: ''};
        await updateDoc(doc(orderDatabase(),'orders',order.id), changes);
        setNotice(tracking ? 'Rastreio salvo. Pedido marcado como enviado.' : 'Código de rastreio removido.');
      }
      catch { setNotice('Não foi possível salvar o rastreamento.'); }
      finally { setSaving(false); }
    }}>
      <label className="block">{jadlog ? 'Código de remessa da Jadlog' : 'Código de rastreio dos Correios'}
        <input className="block rounded border p-2" value={tracking} onChange={e=>{setTracking(e.target.value.trim().toUpperCase());setNotice('');}}
          pattern={jadlog ? '[A-Z0-9\\-]{6,32}' : '[A-Z]{2}[0-9]{9}[A-Z]{2}'} placeholder={jadlog ? 'Número da remessa' : 'AA123456789BR'} maxLength={jadlog ? 32 : 13}/>
      </label>
      <button disabled={saving} className="rounded border px-3 py-2">Salvar rastreio</button>
      <p role="status">{notice}</p>
    </form>}
    <label>Andamento <select className="border border-neutral-400 bg-white text-black p-2 rounded" value={order.status} disabled={saving} onChange={e=>changeStatus(e.target.value as OrderStatus)}>
      {statuses.map(status=><option className="bg-white text-black" key={status} disabled={status === 'Pago' && order.paymentState !== 'Pago'}>{status}</option>)}</select></label>
    <button type="button" disabled={saving} className="ml-3 border border-neutral-400 rounded px-3 py-2 disabled:opacity-50" onClick={async () => {
      setSaving(true);
      setError('');
      try { await updateDoc(doc(orderDatabase(), 'orders', order.id), { archived: !order.archived }); }
      catch { setError('Não foi possível atualizar o arquivo do pedido.'); }
      finally { setSaving(false); }
    }}>{order.archived ? 'Desarquivar pedido' : 'Arquivar pedido'}</button>
    {error && <p role="alert">{error} <button className="underline" onClick={()=>{ setError(''); setAttempt(n=>n+1); }}>Tentar novamente</button></p>}
  </div>;
}

export default function OrdersPanel() {
  const [orders,setOrders] = useState<Order[]>([]);
  useExpiredReservations(orders);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(false);
  const [selected,setSelected] = useState('');
  const [showArchived,setShowArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  useEffect(()=>onSnapshot(query(collection(orderDatabase(),'orders'), orderBy('createdAt','desc')), {includeMetadataChanges:true}, snap=>{
    if (snap.metadata.fromCache) return;
    setOrders(snap.docs.map(d=>({...d.data(), status:orderProgress(d.data().status, d.data().paymentState), id:d.id} as Order)));
    setLoading(false);
  },()=>{setOrders([]);setError(true);setLoading(false);}),[]);
  const term = search.trim().toLocaleLowerCase('pt-BR');
  const compactTerm = term.replaceAll('-', '').replaceAll(' ', '');
  const visibleOrders = orders.filter(order => {
    if (Boolean(order.archived) !== showArchived || (statusFilter && order.status !== statusFilter)) return false;
    return order.delivery.name.toLocaleLowerCase('pt-BR').includes(term)
      || [order.id, displayOrderNumber(order.id)].some(value => value.toLowerCase().replaceAll('-', '').includes(compactTerm));
  });
  return <section className="my-6 space-y-4 text-black">
    <h2 className="text-xl sm:text-2xl font-bold">Pedidos de pronta entrega</h2>
    <div className="flex gap-2">
      <button type="button" aria-pressed={!showArchived} onClick={() => { setShowArchived(false); setSelected(''); }} className={showArchived ? 'px-3 py-2 border rounded bg-white text-black' : 'px-3 py-2 border rounded bg-black text-white'}>Pedidos ativos</button>
      <button type="button" aria-pressed={showArchived} onClick={() => { setShowArchived(true); setSelected(''); }} className={showArchived ? 'px-3 py-2 border rounded bg-black text-white' : 'px-3 py-2 border rounded bg-white text-black'}>Arquivados</button>
    </div>
    <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
      <label className="grid gap-1 text-xs font-bold">Buscar pedido
        <input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Número do pedido ou nome do cliente" className="rounded-lg border border-neutral-300 bg-white p-2.5 text-sm font-normal" />
      </label>
      <label className="grid gap-1 text-xs font-bold">Andamento
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="rounded-lg border border-neutral-300 bg-white p-2.5 text-sm font-normal">
          <option value="">Todos</option>{statuses.map(status=><option key={status}>{status}</option>)}
        </select>
      </label>
    </div>
    {loading && <p>Consultando pedidos…</p>}{error && <p role="alert">Não foi possível consultar os pedidos. Reabra a aba para tentar novamente.</p>}
    {!loading && !error && !visibleOrders.length && <p>{term || statusFilter ? 'Nenhum pedido corresponde à busca.' : showArchived ? 'Nenhum pedido arquivado.' : 'Nenhum pedido ativo.'}</p>}
    {visibleOrders.map(order=><article key={order.id} className="rounded-lg border border-neutral-300 bg-white">
      <button aria-expanded={selected===order.id} className="w-full p-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-neutral-50" onClick={()=>setSelected(selected===order.id ? '' : order.id)}>
        <span><strong className="block break-words font-mono text-sm">{displayOrderNumber(order.id)}</strong><span className="text-sm text-neutral-700">{order.delivery.name}</span></span>
        <span className="text-xs text-neutral-600">{order.createdAt?.toDate().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</span>
        <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-bold">{order.status}</span>
      </button>
      {selected===order.id && <OrderDetails order={order}/>}
    </article>)}
  </section>;
}
