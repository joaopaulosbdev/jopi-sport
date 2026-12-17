import { ChevronDown } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import type { OrderStatus, Payment } from '@/lib/orders';
import { displayOrderNumber } from '@/lib/orderNumber';

const label = 'block text-[10px] font-semibold uppercase tracking-wider text-neutral-400';

type SummaryProps = {
  order: { id: string; createdAt: Timestamp; status: OrderStatus; payment: Payment };
  recipient?: string;
  total: string;
  withoutFreight: boolean;
  open: boolean;
  onToggle: () => void;
};

export default function OrderSummary({order, recipient, total, withoutFreight, open, onToggle}: SummaryProps) {
  const number = displayOrderNumber(order.id);
  const cancelled = order.status === 'Cancelado';
  const date = order.createdAt?.toDate().toLocaleString('pt-BR', { timeZone:'America/Maceio', dateStyle:'short', timeStyle:'medium' });
  return (
    <button type="button" aria-expanded={open} aria-controls={'details-'+order.id}
      onClick={onToggle}
      className="grid w-full text-white cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 rounded-md p-3 text-left hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[#FFD900] lg:grid-cols-[auto_1.4fr_1.35fr_1fr_1fr_auto] lg:gap-3 lg:p-4">
      <span className="flex items-center gap-2 lg:contents">
        <ChevronDown aria-hidden size={18} className={`shrink-0 text-[#FFD900] transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}/>
        <span className="min-w-0"><span className={label}>Pedido</span>
          <strong className="text-[13px] text-[#FFD900]">{number}</strong>
          {recipient && <span className="block text-xs text-neutral-300">{recipient}</span>}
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
        <span className={label}>{withoutFreight ? 'Sem frete' : 'Valor'}</span>
        <strong className="tabular-nums">{total}</strong>
      </span>
    </button>
  );
}
