import type { Product } from '@/types';

const badge = 'inline-flex w-fit items-center gap-1.5 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide';

export function VersionBadge({ version }: { version: Product['version'] }) {
  if (version !== 'jogador' && version !== 'torcedor') return null;
  const colors = version === 'jogador'
    ? 'bg-black text-[#FFD900]'
    : 'bg-[#FFD900] text-[#121415]';
  return <span className={`${badge} border-[#FFD900] ${colors}`}>Versão {version}</span>;
}

export function AvailabilityBadge({ product, quantity }: { product: Product; quantity: number }) {
  if (!product.isReadyDelivery) {
    return <span className={`${badge} border-[#333537] bg-[#121415] text-[#FF48BC]`}>Sob encomenda</span>;
  }
  if (!product.inStock || !(quantity > 0)) {
    return <span className={`${badge} border-red-500 bg-red-700 text-white`}>Fora de estoque</span>;
  }
  return <span className={`${badge} border-[#333537] bg-[#121415] text-[#39FF14]`}>
    <span aria-hidden className="size-1.5 rounded-full bg-current" />Pronta entrega
  </span>;
}
