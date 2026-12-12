'use client';

import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { orderDatabase } from '@/lib/orders';

type Coupon = { code: string; percent: number; active: boolean };

export default function CouponsPanel() {
  const [rows, setRows] = useState<Coupon[]>();
  const [code, setCode] = useState('');
  const [percent, setPercent] = useState('10');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => onSnapshot(collection(orderDatabase(), 'coupons'), snap => {
    setRows(snap.docs.map(d => ({ code: d.id, percent: d.get('percent'), active: d.get('active') })));
  }, () => setError('Não foi possível carregar os cupons. Atualize a página.')), []);

  async function save(action: 'create' | 'toggle' | 'delete', item: Coupon) {
    if (busy) return;
    setNotice('');
    setError('');
    setBusy(true);
    try {
      const db = orderDatabase();
      const ref = doc(db, 'coupons', item.code);
      await runTransaction(db, async tx => {
        const current = await tx.get(ref);
        if (action === 'create') {
          if (current.exists()) throw new Error('Já existe um cupom com esse código.');
          tx.set(ref, { percent: item.percent, active: true });
          return;
        }
        if (!current.exists() || current.get('active') !== item.active || current.get('percent') !== item.percent) {
          throw new Error('O cupom foi alterado. Confira a lista e tente novamente.');
        }
        if (action === 'delete') tx.delete(ref);
        else tx.update(ref, { active: !item.active });
      });
      if (action === 'create') setCode('');
      setConfirm('');
      const result = action === 'create' ? 'criado' : action === 'delete' ? 'excluído' : item.active ? 'desativado' : 'reativado';
      setNotice(`Cupom ${item.code} ${result}.`);
    } catch (err) {
      setError(err instanceof Error && !('code' in err) ? err.message : 'Não foi possível salvar. Confira a conexão e tente novamente.');
    } finally { setBusy(false); }
  }

  return (
    <section className="mt-6 max-w-4xl rounded-2xl border border-neutral-200 bg-white p-4 sm:p-7 text-neutral-900 shadow-sm">
      <h2 className="text-lg font-black uppercase">Cupons de desconto</h2>
      <p className="mt-1 text-sm text-neutral-600">O desconto vale para os produtos. No Pix, o cliente recebe o maior desconto entre o cupom e os 5% da loja.</p>
      <form className="mt-5 grid gap-3 sm:grid-cols-[1fr_9rem_auto] items-end" onSubmit={e => {
        e.preventDefault();
        void save('create', { code, percent: Number(percent), active: true });
      }}>
        <label className="text-sm font-bold">Código
          <input required minLength={3} maxLength={32} pattern="[A-Z0-9_\-]{3,32}" disabled={busy}
            className="mt-1 block w-full rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-black"
            placeholder="Ex. MANTO15" value={code} onChange={e => setCode(e.target.value.trim().toUpperCase())} />
        </label>
        <label className="text-sm font-bold">Desconto (%)
          <input required type="number" min={1} max={99} step={1} disabled={busy} value={percent} onChange={e => setPercent(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-black" />
        </label>
        <button disabled={busy || !rows} className="rounded-lg bg-[#FFD900] px-5 py-3.5 text-xs font-black uppercase disabled:opacity-50">Criar cupom</button>
      </form>
      <p className="mt-2 text-xs text-neutral-600">Use de 3 a 32 caracteres entre letras sem acento, números, hífen e sublinhado.</p>
      <p role="status" className="my-4 text-sm font-bold text-green-800">{notice}</p>
      {error && <p role="alert" className="my-3 text-sm text-red-700">{error}</p>}
      {!rows && !error && <p>Carregando cupons…</p>}
      {rows?.length === 0 && <p>Nenhum cupom cadastrado.</p>}
      {rows?.map(item => (
        <div key={item.code} className="flex flex-wrap items-center gap-3 border-t border-neutral-200 py-4">
          <strong className="break-all font-mono">{item.code}</strong>
          <span className="font-bold">{item.percent}%</span>
          <span className={'rounded-full px-3 py-1 text-xs font-bold ' + (item.active ? 'bg-green-100 text-green-900' : 'bg-neutral-100 text-neutral-700')}>{item.active ? 'Ativo' : 'Inativo'}</span>
          <div className="flex flex-wrap gap-2 sm:ml-auto text-sm font-bold">
            {confirm === item.code ? <>
              <span className="self-center">Excluir este cupom?</span>
              <button disabled={busy} className="p-2" onClick={() => setConfirm('')}>Cancelar</button>
              <button disabled={busy} className="rounded-lg bg-red-700 p-2 text-white" onClick={() => save('delete', item)}>Sim, excluir</button>
            </> : <>
              <button disabled={busy} className="rounded-lg border border-neutral-300 px-4 py-2" onClick={() => save('toggle', item)}>{item.active ? 'Desativar' : 'Reativar'}</button>
              <button disabled={busy} className="p-2 text-red-700" onClick={() => setConfirm(item.code)}>Excluir</button>
            </>}
          </div>
        </div>
      ))}
    </section>
  );
}
