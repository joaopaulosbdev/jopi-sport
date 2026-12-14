export default function SeasonFilter({ recent, hasOlder, value, onChange }: {
  recent: string[];
  hasOlder: boolean;
  value: string;
  onChange: (season: string) => void;
}) {
  return (
    <label>
      <span className="block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1">Temporada:</span>
      <select value={value} onChange={event => onChange(event.target.value)}
        className="w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] text-xs font-mono text-white p-2 focus:outline-none">
        <option value="all">Todas as Temporadas</option>
        {recent.map(season => <option key={season} value={season}>{season}</option>)}
        {hasOlder && <option value="older">Demais temporadas</option>}
      </select>
    </label>
  );
}
