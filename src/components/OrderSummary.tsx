import { ChevronDown } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import type { OrderStatus, Payment } from '@/lib/orders';
import { displayOrderNumber } from '@/lib/orderNumber';

type SummaryProps = {
  order: { id: string; createdAt: Timestamp; status: OrderStatus; payment: Payment };
  light?: boolean;
  recipient?: string;
  total: string;
  withoutFreight: boolean;
  open: boolean;
  onToggle: () => void;
};

export default function OrderSummary({order, light = false, recipient, total, withoutFreight, open, onToggle}: SummaryProps) {
  const label = 'block text-[10px] font-semibold uppercase tracking-wider ' + (light ? 'text-neutral-600' : 'text-neutral-400');
  const accent = light ? 'text-black' : 'text-[#FFD900]';
  const secondary = light ? 'text-neutral-700' : 'text-neutral-300';
  const number = displayOrderNumber(order.id);
  const cancelled = order.status === 'Cancelado';
  const date = order.createdAt?.toDate().toLocaleString('pt-BR', { timeZone:'America/Maceio', dateStyle:'short', timeStyle:'medium' });
  return (
    <button type="button" aria-expanded={open} aria-controls={'details-'+order.id}
      onClick={onToggle}
      className={`grid w-full ${light ? "text-neutral-950 hover:bg-neutral-50 focus-visible:outline-black" : "text-white hover:bg-white/5 focus-visible:outline-[#FFD900]"} cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 rounded-md p-3 text-left focus-visible:outline-2 lg:grid-cols-[auto_1.4fr_1.35fr_1fr_1fr_auto] lg:gap-3 lg:p-4`}>
      <span className="flex items-center gap-2 lg:contents">
        <ChevronDown aria-hidden size={18} className={`shrink-0 ${accent} transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}/>
        <span className="min-w-0"><span className={label}>Pedido</span>
          <strong className={"text-[13px] " + accent}>{number}</strong>
          {recipient && <span className={"block text-xs " + secondary}>{recipient}</span>}
        </span>
      </span>
      <span className={"col-start-1 row-start-2 text-xs lg:col-auto lg:row-auto lg:text-[13px] " + (light ? "text-neutral-900" : "text-neutral-300 lg:text-white")}>
        <span className={label+' max-lg:sr-only'}>Data/hora</span>{date}
      </span>
      <span className={"col-start-1 row-start-3 text-xs lg:col-auto lg:row-auto lg:text-[13px] " + (light ? "text-neutral-900" : "text-neutral-300 lg:text-white")}>
        <span className={label+' max-lg:sr-only'}>Pagamento</span>{order.payment === 'Pix' ? 'Pix' : 'Cartão de crédito'}
      </span>
      <span className="col-start-2 row-start-1 text-right lg:col-auto lg:row-auto lg:text-left">
        <span className={label+' max-lg:sr-only'}>Status</span>
        <strong className={cancelled ? (light ? 'text-xs text-red-700' : 'text-xs text-red-300') : 'text-xs'}>{order.status}</strong>
      </span>
      <span className="col-start-2 row-span-2 row-start-2 text-right lg:col-auto lg:row-auto">
        <span className={label}>{withoutFreight ? 'Sem frete' : 'Valor'}</span>
        <strong className="tabular-nums">{total}</strong>
      </span>
    </button>
  );
}
