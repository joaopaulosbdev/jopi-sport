'use client';

import { useEffect, useState } from 'react';
import { collection, doc, getDocsFromServer, onSnapshot, orderBy, query, Timestamp, updateDoc } from 'firebase/firestore';
import { money, orderAmounts, orderDatabase, statuses } from '@/lib/orders';
import type { Delivery, OrderLine, OrderStatus, Payment } from '@/lib/orders';

interface Order { archived?: boolean; shippingPolicy?: 2; id: string; delivery: Delivery; createdAt: Timestamp; status: OrderStatus; payment: Payment; coupon: string }

function OrderDetails({order}: {order:Order}) {
  const [lines,setLines] = useState<OrderLine[]>([]);
  const [error,setError] = useState('');
  const [saving,setSaving] = useState(false);
  const [attempt,setAttempt] = useState(0);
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
  const amounts = orderAmounts(lines,order.payment,order.coupon,order.shippingPolicy ?? 1);
  return <div className="space-y-3 border-t p-4">
    <p className="font-mono text-xs break-all">Pedido {order.id}</p>
    <p>{delivery.name} · {delivery.phone}<br/>{delivery.address}<br/>{delivery.city} · CEP {delivery.cep}</p>
    {lines.length > 0 ? <>
      <ul className="divide-y">{lines.map((l,i)=><li key={i} className="py-2">{l.quantity} × {l.name} · tamanho {l.size} · {money(l.unitCents)} cada
        {(l.customName || l.customNumber) && <div>Personalização: {l.customName} {l.customNumber}</div>}{l.includePatch && <div>Com patch</div>}</li>)}</ul>
      <p>Subtotal {money(amounts.subtotal)} · Desconto {money(amounts.discount)}{order.coupon && ' (' + order.coupon + ')'}<br/>
      <strong>{amounts.freeShipping ? 'Total' : 'Total sem frete'} {money(amounts.total)}</strong> · Frete {amounts.freeShipping ? 'grátis' : 'a combinar'}<br/>
      Forma de pagamento solicitada: {order.payment === 'Pix' ? 'Pix' : 'Cartão'}</p>
    </> : !error && <p>Carregando itens…</p>}
    <label>Andamento <select className="border border-neutral-400 bg-white text-black p-2 rounded" value={order.status} disabled={saving} onChange={e=>changeStatus(e.target.value as OrderStatus)}>
      {statuses.map(status=><option className="bg-white text-black" key={status}>{status}</option>)}</select></label>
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
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(false);
  const [selected,setSelected] = useState('');
  const [showArchived,setShowArchived] = useState(false);
  useEffect(()=>onSnapshot(query(collection(orderDatabase(),'orders'), orderBy('createdAt','desc')), {includeMetadataChanges:true}, snap=>{
    if (snap.metadata.fromCache) return;
    setOrders(snap.docs.map(d=>({...d.data(), id:d.id} as Order)));
    setLoading(false);
  },()=>{setOrders([]);setError(true);setLoading(false);}),[]);
  return <section className="my-6 space-y-3 text-black">
    <h2 className="text-2xl font-bold">Pedidos de pronta entrega</h2>
    <div className="flex gap-2">
      <button type="button" aria-pressed={!showArchived} onClick={() => { setShowArchived(false); setSelected(''); }} className={showArchived ? 'px-3 py-2 border rounded bg-white text-black' : 'px-3 py-2 border rounded bg-black text-white'}>Pedidos ativos</button>
      <button type="button" aria-pressed={showArchived} onClick={() => { setShowArchived(true); setSelected(''); }} className={showArchived ? 'px-3 py-2 border rounded bg-black text-white' : 'px-3 py-2 border rounded bg-white text-black'}>Arquivados</button>
    </div>
    {loading && <p>Consultando pedidos…</p>}{error && <p role="alert">Não foi possível consultar os pedidos. Reabra a aba para tentar novamente.</p>}
    {!loading && !error && !orders.some(order => Boolean(order.archived) === showArchived) && <p>{showArchived ? 'Nenhum pedido arquivado.' : 'Nenhum pedido ativo.'}</p>}
    {orders.filter(order => Boolean(order.archived) === showArchived).map(order=><article key={order.id} className="rounded border bg-white">
      <button aria-expanded={selected===order.id} className="w-full p-4 flex flex-wrap justify-between gap-2 text-left" onClick={()=>setSelected(selected===order.id ? '' : order.id)}>
        <strong>{order.delivery.name}</strong><span>{order.createdAt.toDate().toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})}</span><span>{order.status}</span>
      </button>
      {selected===order.id && <OrderDetails order={order}/>}
    </article>)}
  </section>;
}
