'use client';

import { useState } from 'react';
import { useStore } from '@/contexts/StoreContext';
import { chartNames, defaultChart, normalizeMeasure, shirtSizes, type ChartKey, type SizeCharts } from '@/lib/shirtSizes';

const fields = { width: 'Largura', length: 'Comprimento', weight: 'Peso' };
const columns = Object.keys(fields) as (keyof typeof fields)[];
const groups = Object.keys(chartNames) as ChartKey[];

export default function SizeChartEditor() {
  const { storeConfig, updateStoreConfig } = useStore();
  const [group, setGroup] = useState<ChartKey>('torcedor');
  const [drafts, setDrafts] = useState<SizeCharts>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const chart = drafts[group] ?? storeConfig.sizeCharts?.[group] ?? defaultChart;

  async function save() {
    const changes: SizeCharts = {};
    for (const key of groups) {
      const draft = drafts[key];
      if (!draft) continue;
      const rows = { ...draft };
      for (const size of shirtSizes) {
        const row = { ...draft[size] };
        for (const field of columns) {
          row[field] = normalizeMeasure(row[field]);
          if (!row[field]) {
            setGroup(key);
            setMessage(`Confira ${fields[field].toLowerCase()} em ${chartNames[key]}, tamanho ${size}. Use um número positivo ou uma faixa crescente.`);
            return;
          }
        }
        rows[size] = row;
      }
      changes[key] = rows;
    }
    setBusy(true);
    try {
      await updateStoreConfig({ sizeCharts: changes });
      setDrafts({});
      setMessage('Medidas salvas na loja.');
    } catch {
      setMessage('Não foi possível salvar. Confira a conexão e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 max-w-3xl rounded-2xl border border-neutral-200 bg-white p-3 sm:p-7 shadow-sm text-neutral-900 space-y-4">
      <h2 className="text-base font-black uppercase">Tabela de medidas</h2>
      <p className="text-sm">Camisas femininas usam a tabela Feminina em ambas as versões. As demais usam a tabela da versão cadastrada.</p>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-neutral-100 p-1">
        {groups.map(key => (
          <button type="button" key={key} aria-pressed={group === key} onClick={() => { setGroup(key); setMessage(''); }}
            className="rounded-md py-3 text-xs font-bold aria-pressed:bg-[#FFD900]">
            {chartNames[key]}{drafts[key] && ' *'}
          </button>
        ))}
      </div>
      <p className="text-sm text-neutral-600">
        {!storeConfig.sizeCharts?.[group] && 'Esta tabela parte das estimativas originais. '}
        Informe um valor ou uma faixa, como 52,5 ou 50-52. Meça a largura de axila a axila.
      </p>
      <table className="w-full table-fixed text-center text-[11px] sm:text-sm">
        <thead><tr>
          <th className="w-10 sm:w-16">Tam.</th>
          {columns.map(field => <th key={field} className="pb-2 break-words">{fields[field]}<br />({field === 'weight' ? 'kg' : 'cm'})</th>)}
        </tr></thead>
        <tbody>
          {shirtSizes.map(size => (
            <tr key={size} className="border-t border-neutral-100">
              <th scope="row">{size}</th>
              {columns.map(field => (
                <td key={field} className="px-0.5 py-1 sm:px-2">
                  <input aria-label={`${fields[field]} ${size}`} disabled={busy} maxLength={15}
                    className="w-full min-w-0 rounded-md border border-neutral-300 bg-white text-center text-black py-2 focus:outline-2 focus:outline-[#FFD900] aria-invalid:border-red-600"
                    value={chart[size][field]} aria-invalid={!normalizeMeasure(chart[size][field])}
                    onChange={event => {
                      setMessage('');
                      setDrafts({ ...drafts, [group]: { ...chart, [size]: { ...chart[size], [field]: event.target.value } } });
                    }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm">{message || (Object.keys(drafts).length > 0 && '* Alterações ainda não salvas')}</p>
        <button type="button" disabled={busy || !Object.keys(drafts).length} onClick={save}
          className="rounded-md bg-[#FFD900] px-5 py-3 text-xs font-black uppercase text-black disabled:opacity-50">
          {busy ? 'Salvando…' : 'Salvar medidas'}
        </button>
      </div>
    </section>
  );
}
