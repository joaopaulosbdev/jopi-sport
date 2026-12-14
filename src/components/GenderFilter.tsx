import { genderNames, type GenderFilterValue } from '@/lib/productTitle';

export default function GenderFilter({ value, onChange, admin = false }: {
  value: GenderFilterValue;
  onChange: (value: GenderFilterValue) => void;
  admin?: boolean;
}) {
  return (
    <label className={admin ? 'sm:w-44' : 'block min-w-0'}>
      <span className={admin ? 'sr-only' : 'block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1'}>Gênero</span>
      <select value={value} onChange={e => onChange(e.target.value as GenderFilterValue)}
        className={admin
          ? 'w-full rounded-lg border border-neutral-300 bg-[#F8F9FA] p-2 text-xs text-black'
          : 'w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] text-xs font-mono text-white p-2 focus:outline-none'}>
        <option value="all">Todos os gêneros</option>
        {Object.entries(genderNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
  );
}
