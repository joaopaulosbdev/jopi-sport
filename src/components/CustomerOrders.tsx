"use client";

import { Check, ChevronDown, CircleCheck, ClipboardList, CreditCard, ExternalLink, House, MapPin, MessageCircle, Package, Shirt, Truck, UserRound } from 'lucide-react';
import CatalogPhoto from './CatalogPhoto';
import { useStore } from '@/contexts/StoreContext';
import { whatsappUrl } from '@/lib/encomenda';
import { useEffect, useRef, useState } from 'react';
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
      </> : <p className="mt-1">{PREORDER_TERM}{!paid && ' As datas serão exibidas após a confirmação do pagamento.'}</p>}
    </div>
  );
}

function Progress({ status }: { status: OrderStatus }) {
  const steps = [
    ['Processando', 'Pedido', ClipboardList],
    ['Pago', 'Pago', CreditCard],
    ['Em separação', 'Separação', Package],
    ['Enviado', 'Enviado', Truck],
    ['Entregue', 'Entregue', House],
  ] as const;
  const current = steps.findIndex(([value]) => value === status);
  if (current < 0) return null;
  return <ol aria-label="Andamento do pedido" className="-mx-2 grid grid-cols-5 py-4 sm:py-6">
    {steps.map(([value, label, Icon], i) => (
      <li key={value} aria-current={current === i ? 'step' : undefined}
        className="relative flex flex-col items-center gap-2 text-center text-[10px] min-[390px]:text-xs sm:text-sm">
        {i > 0 && <span aria-hidden className={`absolute right-1/2 top-3.5 h-0.5 w-full sm:top-4 ${i <= current ? 'bg-[#FFD900]' : 'bg-neutral-700'}`} />}
        <span className={`relative z-10 grid size-7 place-items-center rounded-full border sm:size-8 ${i <= current ? 'border-[#FFD900] bg-[#FFD900] text-black' : 'border-neutral-600 bg-[#1e2021] text-neutral-400'}`}>
          {i < current ? <Check size={15} aria-hidden /> : <Icon size={15} aria-hidden />}
        </span>
        <span className={i === current ? 'font-bold text-[#FFD900]' : i < current ? 'text-white' : 'text-neutral-400'}>{label}</span>
      </li>
    ))}
  </ol>;
}


const label = 'block text-[10px] font-semibold uppercase tracking-wider text-neutral-400';

function OrderCard({order, now}: {order: CustomerOrder; now: number}) {
  const {products, storeConfig} = useStore();
  const [payError,setPayError] = useState('');
  const [open,setOpen] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const [visible,setVisible] = useState(false);
  // O total depende dos itens. Só consulte os pedidos próximos da área visível.
  useEffect(() => {
    const element = row.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, {rootMargin: '160px'});
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [lines,setLines] = useState<OrderLine[]>();
  const [failed,setFailed] = useState(false);
  const [retry,setRetry] = useState(0);
  useEffect(() => {
    if (lines || (!visible && 'IntersectionObserver' in window)) return;
    const auth = getCustomerAuth();
    if (!auth) return;
    let active = true;
    getDocsFromServer(collection(getFirestore(auth.app),'orders',order.id,'items')).then(result => {
      if (!active) return;
      if (result.empty) setFailed(true);
      else setLines(result.docs.map(d=>d.data() as OrderLine));
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [visible, lines, order.id, retry]);
  const amounts = lines && orderAmounts(lines,order.payment,order.coupon,order.shippingPolicy ?? 1,order.couponPercent,order.discountPolicy ?? (order.campaign ? 1 : 0));
  const freight = order.shipping?.cents ?? (amounts?.freeShipping ? 0 : undefined);
  const fee = order.shipping?.importFeeCents ?? 0;
  const { name, phone, address, city, cep } = order.delivery;
  const split = order.discountPolicy === 2 || !order.coupon;
  const number = displayOrderNumber(order.id);
  const help = whatsappUrl(storeConfig.whatsappNumber, 'Olá, Jopi Sport! Preciso de ajuda com o pedido ' + number + '.');
  const cancelled = order.status === 'Cancelado';
  const paid = order.paymentState === 'Pago';
  const pending = !cancelled && order.paymentState === 'Aguardando pagamento';
  const expired = now >= order.createdAt.toMillis() + 3600000;
  const jadlog = order.shipping?.name === 'Jadlog';

  const date = order.createdAt.toDate().toLocaleString('pt-BR', { timeZone:'America/Maceio', dateStyle:'short', timeStyle:'medium' });
  const total = amounts ? money(amounts.total + fee + (freight ?? 0)) : failed ? 'Indisponível' : '…';
  return (
    <li ref={row} className={`rounded-lg border border-[#393c3e] border-l-4 bg-[#121415] text-sm [overflow-wrap:anywhere] ${cancelled ? 'border-l-red-400' : 'border-l-[#FFD900]'}`}>
      <button type="button" aria-expanded={open} aria-controls={'details-'+order.id}
        onClick={()=>{setVisible(true);setOpen(!open);}}
        className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 rounded-md p-3 text-left hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[#FFD900] lg:grid-cols-[auto_1.4fr_1.35fr_1fr_1fr_auto] lg:gap-3 lg:p-4">
        <span className="flex items-center gap-2 lg:contents">
          <ChevronDown aria-hidden size={18} className={`shrink-0 text-[#FFD900] transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}/>
          <span className="min-w-0"><span className={label}>Pedido</span>
            <strong className="text-[13px] text-[#FFD900]">{number}</strong>
          </span>
        </span>
        <span className="col-start-1 row-start-2 text-xs text-neutral-300 lg:col-auto lg:row-auto lg:text-[13px] lg:text-white">
          <span className={label+' max-lg:sr-only'}>Data/hora</span>{date}
        </span>
        <span className="col-start-1 row-start-3 text-xs text-neutral-300 lg:col-auto lg:row-auto lg:text-[13px] lg:text-white">
          <span className={label+' max-lg:sr-only'}>Pagamento</span>{order.payment === 'Pix' ? 'Pix' : 'Cartão de crédito'}
        </span>
        <span className="col-start-2 row-start-1 text-right lg:col-auto lg:row-auto lg:text-left">
          <span className={label+' max-lg:sr-only'}>Status</span>
          <strong className={cancelled ? 'text-xs text-red-300' : 'text-xs'}>{order.status}</strong>
        </span>
        <span className="col-start-2 row-span-2 row-start-2 text-right lg:col-auto lg:row-auto">
          <span className={label}>{amounts && freight === undefined ? 'Sem frete' : 'Valor'}</span>
          <strong className="tabular-nums">{total}</strong>
        </span>
      </button>
      <div id={'details-'+order.id} hidden={!open} className="border-t border-neutral-700 px-3 sm:px-5">
        {open && <>
          <Progress status={order.status}/>
          <div className={cancelled ? "space-y-3 py-4" : "space-y-3 pb-4"}>
            {order.shipping && <p className="flex items-center gap-2 text-neutral-200"><Truck size={17} className="shrink-0 text-[#FFD900]" aria-hidden/>
              {order.shipping.name} · {order.shipping.cents ? money(order.shipping.cents) : 'Frete grátis'}
              {order.shipping.days != null && ' · ' + order.shipping.days + (order.shipping.days === 1 ? ' dia útil' : ' dias úteis')}</p>}
            <DeliveryEstimate order={order}/>
            {order.trackingCode && <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#232526] p-3">
              <div><p className="text-xs text-neutral-300">Código de rastreio</p><strong className="select-all font-mono">{order.trackingCode}</strong></div>
              <a className="inline-flex min-h-11 items-center gap-2 font-bold text-[#FFD900] underline" target="_blank" rel="noopener noreferrer"
                href={jadlog ? 'https://www.jadlog.com.br/siteInstitucional/tracking.jad' : 'https://rastreamento.correios.com.br/app/index.php?objetos='+encodeURIComponent(order.trackingCode)}>
                {jadlog ? 'Rastrear na Jadlog' : 'Rastrear pedido'}<ExternalLink size={15} aria-hidden/></a>
            </div>}
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border-l-4 border-[#FFD900] bg-[#232526] p-3">
            <div>
              <h4 className="flex items-center gap-2 font-bold">{paid ? <CircleCheck size={17} className="text-green-400" aria-hidden/> : <CreditCard size={17} aria-hidden/>}
                {order.payment === 'Pix' ? 'Pix' : 'Cartão de crédito'}</h4>
              <p className="mt-1 text-neutral-200">{paid ? 'Pagamento confirmado' + (order.paidAt ? ' em ' + order.paidAt.toDate().toLocaleDateString('pt-BR',{timeZone:'America/Maceio'}) : '') : cancelled ? 'Pedido cancelado' : pending && expired ? 'Prazo encerrado. Aguardando atualização do pedido.' : order.paymentState}</p>
              {cancelled && paid && <p>Entre em contato com a loja para combinar o envio ou o estorno.</p>}
            </div>
            {pending && !expired && <button type="button" className="min-h-11 w-full cursor-pointer rounded bg-[#FFD900] px-4 font-bold text-black sm:w-auto" onClick={async()=>{
              setPayError('');
              try {window.location.assign(await paymentLink(order.id));} catch {setPayError(order.id);}
            }}>Pagar pedido</button>}
            {payError === order.id && <p role="alert">Não foi possível abrir o pagamento. Confira o prazo com a loja.</p>}
          </div>
          <div className="space-y-4 pb-4">
            <div className="grid gap-4 rounded-md bg-[#232526] p-3 sm:grid-cols-2 sm:p-4">
              <div><h4 className="mb-1 flex items-center gap-2 font-bold"><UserRound size={16} aria-hidden className="text-[#FFD900]"/>Destinatário</h4>
                <p>{name}</p><p className="text-neutral-300">{phone}</p></div>
              <div><h4 className="mb-1 flex items-center gap-2 font-bold"><MapPin size={16} aria-hidden className="text-[#FFD900]"/>Endereço de entrega</h4>
                <p>{address}</p><p className="text-neutral-300">{city} · CEP {cep.replace(/^(\d{5})(\d{3})$/, '$1-$2')}</p></div>
            </div>
            {lines && amounts ? <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <div><h4 className="font-bold">Itens do pedido ({amounts.quantity})</h4>
                <ul className="divide-y divide-neutral-700">{lines.map((line,i)=>{
                  const image = products.find(product=>product.id===line.productId)?.images[0];
                  return <li key={i} className="flex gap-3 py-3">
                    <div className="relative grid h-16 w-13 shrink-0 place-items-center overflow-hidden rounded bg-neutral-800">
                      <Shirt size={22} className="text-neutral-400" aria-hidden/>
                      {image && <CatalogPhoto src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover"/>}
                    </div>
                    <div className="min-w-0"><p className="font-bold">{line.name}</p>
                      <p className="text-xs text-neutral-300">Tamanho {line.size} · {line.quantity} × {money(line.unitCents)}</p>
                      {(line.customName || line.customNumber) && <p>Personalização · {line.customName} {line.customNumber}</p>}
                      {line.includePatch && <p>Com patch</p>}
                    </div>
                  </li>;
                })}</ul>
              </div>
              <dl className="space-y-2 self-start rounded-md bg-[#232526] p-3 tabular-nums [&>div]:flex [&>div]:justify-between [&>div]:gap-2 [&_dd]:shrink-0">
                <div><dt>Subtotal</dt><dd>{money(amounts.subtotal)}</dd></div>
                {split && amounts.pixDiscount > 0 && <div><dt>Desconto Pix</dt><dd>− {money(amounts.pixDiscount)}</dd></div>}
                {split && amounts.couponDiscount > 0 && <div><dt>Cupom {order.coupon}</dt><dd>− {money(amounts.couponDiscount)}</dd></div>}
                {!split && amounts.discount > 0 && <div><dt>Desconto · {order.coupon}</dt><dd>− {money(amounts.discount)}</dd></div>}
                <div><dt>Frete</dt><dd>{freight === undefined ? 'A combinar' : freight ? money(freight) : 'Grátis'}</dd></div>
                {order.shippingPolicy === 4 && <div><dt>Taxa de importação</dt><dd>{fee ? money(fee) : 'Isenta'}</dd></div>}
                <div className="border-t border-neutral-600 pt-3 text-base font-bold"><dt>{freight === undefined ? 'Total sem frete' : 'Total'}</dt><dd className="text-[#FFD900]">{total}</dd></div>
              </dl>
            </div> : failed ? <button className="min-h-11 underline" onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>Falha ao carregar itens. Tentar novamente</button> : <p role="status">Carregando itens…</p>}
          </div>
          {help && <a href={help} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 border-t border-neutral-700 font-bold text-[#FFD900] hover:underline sm:justify-end"><MessageCircle size={17} aria-hidden/>Preciso de ajuda</a>}
        </>}
      </div>
    </li>
  );
}

export default function CustomerOrders({ uid }: { uid: string }) {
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
  return <ul className="-mx-3 space-y-3 sm:mx-0">
    {orders.map(order => <OrderCard key={order.id} order={order} now={now}/>)}
  </ul>;
}
