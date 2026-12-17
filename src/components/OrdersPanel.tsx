'use client';

import { useEffect, useRef, useState } from 'react';
import { collection, doc, getDocFromServer, getDocsFromServer, onSnapshot, orderBy, query, Timestamp, updateDoc, where } from 'firebase/firestore';
import { PREORDER_TERM, orderProgress, money, orderAmounts, orderDatabase, statuses } from '@/lib/orders';
import type { Delivery, OrderLine, OrderShipping, OrderStatus, Payment } from '@/lib/orders';
import OrderSummary from './OrderSummary';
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

const statusBorder: Record<OrderStatus, string> = {
  Processando: 'border-l-yellow-400',
  Pago: 'border-l-blue-500',
  'Em separação': 'border-l-orange-500',
  Enviado: 'border-l-violet-500',
  Entregue: 'border-l-emerald-500',
  Cancelado: 'border-l-red-500',
};

type ItemsCache = Map<string, Promise<OrderLine[]>>;

function OrderRow({order, open, onToggle, cache}: {
  order: Order; open: boolean; onToggle: () => void; cache: ItemsCache;
}) {
  const row = useRef<HTMLElement>(null);
  const [lines,setLines] = useState<OrderLine[]>([]);
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    function load() {
      let pending = cache.get(order.id);
      if (!pending) {
        pending = getDocsFromServer(collection(orderDatabase(),'orders',order.id,'items')).then(snapshot => {
          if (!snapshot.docs.length) throw new Error('Pedido sem itens');
          return snapshot.docs.map(d=>d.data() as OrderLine);
        }).catch(error => {
          cache.delete(order.id);
          throw error;
        });
        cache.set(order.id,pending);
      }
      pending.then(items=>{ if (active) setLines(items); })
        .catch(()=>{ if (active) setFailed(true); });
    }
    const element = row.current;
    if (element && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries=>{
        if (!entries.some(e=>e.isIntersecting)) return;
        observer.disconnect();
        load();
      },{rootMargin:'160px'});
      observer.observe(element);
      return ()=>{ active=false; observer.disconnect(); };
    }
    load();
    return ()=>{ active=false; };
  },[order.id,cache,attempt]);

  const amounts = orderAmounts(lines,order.payment,order.coupon,order.shippingPolicy ?? 1,order.couponPercent,order.discountPolicy ?? (order.campaign ? 1 : 0));
  const total = lines.length ? money(amounts.total + (order.shipping?.importFeeCents ?? 0) + (order.shipping?.cents ?? 0)) : failed ? 'Indisponível' : '…';
  return <article ref={row} className={`rounded-lg border border-neutral-300 border-l-4 bg-white text-sm [overflow-wrap:anywhere] ${statusBorder[order.status]}`}>
    <OrderSummary light order={order} recipient={order.delivery.name} open={open} onToggle={onToggle}
      total={total} withoutFreight={!!lines.length && !order.shipping && !amounts.freeShipping}/>
    <div id={'details-'+order.id} hidden={!open} className="rounded-b-md bg-white">
      {open && <OrderDetails order={order} lines={lines} amounts={amounts} total={total} failed={failed}
        retry={()=>{setFailed(false);setAttempt(n=>n+1);}}/>}
    </div>
  </article>;
}

function OrderDetails({order,lines,amounts,total,failed,retry}: {
  order: Order; lines: OrderLine[]; amounts: ReturnType<typeof orderAmounts>; total: string; failed: boolean; retry: () => void;
}) {
  const jadlog = order.shipping?.name === 'Jadlog';
  const [error,setError] = useState('');
  const [tracking,setTracking] = useState(order.trackingCode ?? '');
  const [notice,setNotice] = useState('');
  const [saving,setSaving] = useState(false);
  const deadline = order.createdAt.toMillis() + 3600000;
  const [expired, setExpired] = useState(() => Date.now() >= deadline);
  useEffect(() => {
    if (expired || order.paymentState !== 'Aguardando pagamento') return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(timer);
  }, [deadline, expired, order.paymentState]);
  const [copyMessage, setCopyMessage] = useState('');
  async function changeStatus(status: OrderStatus) {
    setSaving(true);
    setError('');
    try { await updateDoc(doc(orderDatabase(),'orders',order.id), {status}); }
    catch { setError('Não foi possível atualizar o andamento.'); }
    finally { setSaving(false); }
  }
  const {delivery} = order;
  return <div className="space-y-4 border-t border-neutral-200 p-3 text-sm sm:p-5 [&_button]:min-h-11 [&_button]:cursor-pointer">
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
      <strong>{order.shipping || amounts.freeShipping ? 'Total' : 'Total sem frete'} {total}</strong> · Frete {order.shipping ? (
        <>{order.shipping.name} · {order.shipping.cents ? money(order.shipping.cents) : 'grátis'}{order.shipping.days != null && ' · ' + order.shipping.days + ' dias úteis'}</>
      ) : amounts.freeShipping ? 'grátis' : 'a combinar'}<br/>
      {order.shippingPolicy === 4 && <>{PREORDER_TERM}<br/>Taxa de importação · {order.shipping?.importFeeCents ? money(order.shipping.importFeeCents) : "Isenta"}<br/></>}
      Forma de pagamento solicitada: {order.payment === 'Pix' ? 'Pix' : 'Cartão'}</p>
    </> : failed ? <p role="alert">Não foi possível carregar os itens. <button type="button" className="min-h-11 underline" onClick={retry}>Tentar novamente</button></p> : <p>Carregando itens…</p>}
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
        <input className="block min-h-11 w-full max-w-sm rounded border p-2" value={tracking} onChange={e=>{setTracking(e.target.value.trim().toUpperCase());setNotice('');}}
          pattern={jadlog ? '[A-Z0-9\\-]{6,32}' : '[A-Z]{2}[0-9]{9}[A-Z]{2}'} placeholder={jadlog ? 'Número da remessa' : 'AA123456789BR'} maxLength={jadlog ? 32 : 13}/>
      </label>
      <button disabled={saving} className="min-h-11 w-full rounded bg-black px-4 py-2 font-bold text-[#FFD900] sm:w-auto">Salvar rastreio</button>
      <p role="status">{notice}</p>
    </form>}
    <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]"><label className="grid gap-1 font-medium">Andamento <select className="min-h-11 border border-neutral-400 bg-white text-black p-2 rounded" value={order.status} disabled={saving} onChange={e=>changeStatus(e.target.value as OrderStatus)}>
      {statuses.map(status=><option className="bg-white text-black" key={status} disabled={status === 'Pago' && order.paymentState !== 'Pago'}>{status}</option>)}</select></label>
    <button type="button" disabled={saving} className="min-h-11 border border-neutral-400 rounded px-3 py-2 disabled:opacity-50" onClick={async () => {
      setSaving(true);
      setError('');
      try { await updateDoc(doc(orderDatabase(), 'orders', order.id), { archived: !order.archived }); }
      catch { setError('Não foi possível atualizar o arquivo do pedido.'); }
      finally { setSaving(false); }
    }}>{order.archived ? 'Desarquivar pedido' : 'Arquivar pedido'}</button></div>
    {error && <p role="alert">{error} <button className="underline" onClick={()=>{ setError(''); retry(); }}>Tentar novamente</button></p>}
  </div>;
}

export default function OrdersPanel({ customerUid }: { customerUid?: string } = {}) {
  const [cache] = useState<ItemsCache>(()=>new Map());
  const [orders,setOrders] = useState<Order[]>([]);
  useExpiredReservations(orders);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(false);
  const [selected,setSelected] = useState('');
  const [showArchived,setShowArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  useEffect(()=>onSnapshot(query(collection(orderDatabase(),'orders'), customerUid ? where('customerUid','==',customerUid) : orderBy('createdAt','desc')), {includeMetadataChanges:true}, snap=>{
    if (snap.metadata.fromCache) return;
    const list = snap.docs.map(d=>({...d.data(), status:orderProgress(d.data().status, d.data().paymentState), id:d.id} as Order));
    if (customerUid) list.sort((a,b)=>b.createdAt.toMillis()-a.createdAt.toMillis());
    setOrders(list);
    setLoading(false);
  },()=>{setOrders([]);setError(true);setLoading(false);}),[customerUid]);
  const term = search.trim().toLocaleLowerCase('pt-BR');
  const compactTerm = term.replaceAll('-', '').replaceAll(' ', '');
  const visibleOrders = orders.filter(order => {
    if (Boolean(order.archived) !== showArchived || (statusFilter && order.status !== statusFilter)) return false;
    return order.delivery.name.toLocaleLowerCase('pt-BR').includes(term)
      || [order.id, displayOrderNumber(order.id)].some(value => value.toLowerCase().replaceAll('-', '').includes(compactTerm));
  });
  return <section className="my-6 space-y-4 text-black [color-scheme:light] [&_select]:cursor-pointer">
    <h2 className="text-xl sm:text-2xl font-bold">Pedidos{customerUid && !loading && !error && ` (${orders.length})`}</h2>
    {customerUid && !loading && !error && <p className="text-sm">{orders.filter(o=>o.paymentState==='Pago').length} pagos · {orders.filter(o=>o.archived).length} arquivados</p>}
    <div className="flex flex-wrap gap-2 text-sm [&>button]:min-h-11">
      <button type="button" aria-pressed={!showArchived} onClick={() => { setShowArchived(false); setSelected(''); }} className={showArchived ? 'px-3 py-2 border rounded bg-white text-black' : 'px-3 py-2 border rounded bg-black text-white'}>Pedidos ativos</button>
      <button type="button" aria-pressed={showArchived} onClick={() => { setShowArchived(true); setSelected(''); }} className={showArchived ? 'px-3 py-2 border rounded bg-black text-white' : 'px-3 py-2 border rounded bg-white text-black'}>Arquivados</button>
    </div>
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      <label className="grid gap-1 text-xs font-bold">Buscar pedido
        <input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Número do pedido ou nome do cliente" className="min-h-11 min-w-0 w-full rounded-lg border border-neutral-300 bg-white p-2.5 text-sm font-normal" />
      </label>
      <label className="grid gap-1 text-xs font-bold">Andamento
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="min-h-11 min-w-0 w-full rounded-lg border border-neutral-300 bg-white p-2.5 text-sm font-normal text-black [&_option]:bg-white [&_option]:text-black">
          <option value="">Todos</option>{statuses.map(status=><option key={status}>{status}</option>)}
        </select>
      </label>
    </div>
    {loading && <p>Consultando pedidos…</p>}{error && <p role="alert">Não foi possível consultar os pedidos. Reabra a aba para tentar novamente.</p>}
    {!loading && !error && !visibleOrders.length && <p>{term || statusFilter ? 'Nenhum pedido corresponde à busca.' : showArchived ? 'Nenhum pedido arquivado.' : 'Nenhum pedido ativo.'}</p>}
    {visibleOrders.map(order=><OrderRow key={order.id} order={order} cache={cache} open={selected===order.id}
      onToggle={()=>setSelected(selected===order.id ? '' : order.id)}/>)}
  </section>;
}
