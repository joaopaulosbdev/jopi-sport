import type { Product } from '@/types';

const labels: Record<Product['type'], string> = {
  home: 'Titular (I)',
  away: 'Reserva (II)',
  third: '3º uniforme (III)',
  special: 'Edição especial',
  retro: 'Retrô',
  training: 'Treino',
};

export type ShirtTypeValue = Product['type'] | 'all';

export default function ShirtTypeFilter({ value, onChange }: {
  value: ShirtTypeValue;
  onChange: (value: ShirtTypeValue) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1">Tipo de camisa</span>
      <select value={value} onChange={e => onChange(e.target.value as ShirtTypeValue)}
        className="w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] text-xs font-mono text-white p-2 focus:outline-none">
        <option value="all">Todos os tipos</option>
        {Object.entries(labels).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  );
}
