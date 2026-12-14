'use client';

import { useEffect, useState } from 'react';
import { Timestamp, collection, doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { orderDatabase } from '@/lib/orders';

type Coupon = { code: string; percent: number; active: boolean; campaign: string; expiresAt: Timestamp | null; limit: number; once: boolean };
const dateText = (date: Timestamp | null) => date ? new Date(date.toMillis() - 1 - 3*3600000).toISOString().slice(0,10) : '';
const today = (now: number) => new Date(now - 3*3600000).toISOString().slice(0,10);

export default function CouponsPanel() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const [rows, setRows] = useState<Coupon[]>();
  const [code, setCode] = useState('');
  const [percent, setPercent] = useState('10');
  const [editing, setEditing] = useState<Coupon>();
  const [end, setEnd] = useState('');
  const [limit, setLimit] = useState('');
  const [once, setOnce] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  function edit(item?: Coupon) {
    setEditing(item);
    setCode(item?.code ?? '');
    setPercent(String(item?.percent ?? 10));
    setEnd(dateText(item?.expiresAt ?? null));
    setLimit(item?.limit ? String(item.limit) : '');
    setOnce(item?.once ?? false);
    setNotice('');
    setError('');
    setConfirm('');
  }
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => onSnapshot(collection(orderDatabase(), 'coupons'), snap => {
    setRows(snap.docs.map(d => ({ ...d.data(), code: d.id } as Coupon)));
  }, () => setError('Não foi possível carregar os cupons. Atualize a página.')), []);

  useEffect(() => {
    const listeners = rows?.filter(item => item.campaign).map(({campaign}) =>
      onSnapshot(doc(orderDatabase(), 'couponUsage', campaign), snap => {
        setCounts(old => ({ ...old, [campaign]: snap.data()?.total ?? 0 }));
      }, () => setError('Não foi possível consultar os usos.')));
    return () => listeners?.forEach(stop => stop());
  }, [rows]);

  async function save(action: 'edit' | 'create' | 'toggle' | 'delete', item: Coupon) {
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
          tx.set(ref, { percent: item.percent, active: true, campaign: item.campaign, limit: item.limit, once: item.once, expiresAt: item.expiresAt });
          return;
        }
        if (!current.exists() || current.get('active') !== item.active || current.get('campaign') !== item.campaign || current.get('percent') !== (action === 'edit' ? editing?.percent : item.percent)) {
          throw new Error('O cupom foi alterado. Confira a lista e tente novamente.');
        }
        if (action === 'delete') tx.delete(ref);
        else if (action === 'edit') tx.update(ref, { percent: item.percent, limit: item.limit, once: item.once, expiresAt: item.expiresAt });
        else tx.update(ref, { active: !item.active });
      });
      if (action === 'create' || editing?.code === item.code) edit();
      setConfirm('');
      const result = action === 'edit' ? 'atualizado' : action === 'create' ? 'criado' : action === 'delete' ? 'excluído' : item.active ? 'desativado' : 'reativado';
      setNotice(`Cupom ${item.code} ${result}.`);
    } catch (err) {
      setError(err instanceof Error && !('code' in err) ? err.message : 'Não foi possível salvar. Confira a conexão e tente novamente.');
    } finally { setBusy(false); }
  }

  return (
    <section className="mt-6 max-w-4xl rounded-2xl border border-neutral-200 bg-white p-4 sm:p-7 text-neutral-900 shadow-sm">
      <h2 className="text-lg font-black uppercase">Cupons de desconto</h2>
      <p className="mt-1 text-sm text-neutral-600">O desconto vale para os produtos. No Pix, aplicamos primeiro os 5% de desconto e depois o cupom sobre o valor restante.</p>
      <form className="mt-5 grid gap-3 sm:grid-cols-[1fr_9rem_auto] items-end" onSubmit={e => {
        e.preventDefault();
        const expiresAt = end ? Timestamp.fromMillis(Date.parse(end + 'T00:00:00-03:00') + 86400000) : null;
        void save(editing ? 'edit' : 'create', { code, percent: Number(percent), active: editing?.active ?? true,
          campaign: editing?.campaign ?? crypto.randomUUID(), expiresAt, limit: Number(limit), once });
      }}>
        <label className="text-sm font-bold">Código
          <input required minLength={3} maxLength={32} readOnly={!!editing} pattern="[A-Z0-9_\-]{3,32}" disabled={busy}
            className="mt-1 block w-full rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-black"
            placeholder="Ex. MANTO15" value={code} onChange={e => setCode(e.target.value.trim().toUpperCase())} />
        </label>
        <label className="text-sm font-bold">Desconto (%)
          <input required type="number" min={1} max={99} step={1} disabled={busy} value={percent} onChange={e => setPercent(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-black" />
        </label>
        <label className="text-sm font-bold">Validade
          <input type="date" min={today(now)} value={end} disabled={busy} onChange={e => setEnd(e.target.value)}
            className="mt-1 block w-full min-w-0 rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-black" />
        </label>
        <label className="text-sm font-bold">Limite total de usos
          <input type="number" min={1} max={999999} step={1} value={limit} placeholder="Ilimitado" disabled={busy}
            onChange={e => setLimit(e.target.value)} className="mt-1 block w-full rounded-lg border border-neutral-300 bg-neutral-50 p-3 text-black" />
        </label>
        <label className="sm:col-span-2 self-center flex gap-2 items-center text-sm font-bold">
          <input type="checkbox" checked={once} onChange={e => setOnce(e.target.checked)} disabled={busy} className="size-5 accent-black" />
          Um uso por cliente
        </label>
        <div className="flex gap-3 sm:col-span-3">
          <button disabled={busy || !rows} className="rounded-lg bg-[#FFD900] px-5 py-3.5 text-xs font-black uppercase disabled:opacity-50">{editing ? 'Salvar alterações' : 'Criar cupom'}</button>
          {editing && <button type="button" disabled={busy} onClick={() => edit()}>Cancelar edição</button>}
        </div>
      </form>
      <p className="mt-2 text-xs text-neutral-600">Use de 3 a 32 caracteres entre letras sem acento, números, hífen e sublinhado.</p>
      <p className="mt-2 text-xs text-neutral-600">Válido até o fim do dia em Brasília. Deixe a data ou o limite em branco para não restringir. Pedidos pendentes reservam um uso até o pagamento ou a expiração.</p>
      <p role="status" className="my-4 text-sm font-bold text-green-800">{notice}</p>
      {error && <p role="alert" className="my-3 text-sm text-red-700">{error}</p>}
      {!rows && !error && <p>Carregando cupons…</p>}
      {rows?.length === 0 && <p>Nenhum cupom cadastrado.</p>}
      {rows?.map(item => {
        const status = !item.active ? 'Inativo' : item.expiresAt && item.expiresAt.toMillis() <= now ? 'Vencido'
          : item.limit && counts[item.campaign] >= item.limit ? 'Esgotado' : 'Ativo';
        return (
        <div key={item.code} className="flex flex-wrap items-center gap-3 border-t border-neutral-200 py-4">
          <div className="min-w-0">
            <strong className="break-all font-mono">{item.code}</strong>
            <p className="text-xs text-neutral-600">{counts[item.campaign] ?? '…'} / {item.limit || '∞'} usos · {item.once ? '1 por cliente' : 'Sem limite individual'}</p>
            <p className="text-xs text-neutral-600">{item.expiresAt ? 'Até ' + dateText(item.expiresAt).split('-').reverse().join('/') : 'Sem vencimento'}</p>
          </div>
          <span className="font-bold">{item.percent}%</span>
          <span className={'rounded-full px-3 py-1 text-xs font-bold ' + (status === 'Ativo' ? 'bg-green-100 text-green-900' : 'bg-neutral-100 text-neutral-700')}>{status}</span>
          <div className="flex flex-wrap gap-2 sm:ml-auto text-sm font-bold">
            {confirm === item.code ? <>
              <span className="self-center">Excluir este cupom?</span>
              <button disabled={busy} className="p-2" onClick={() => setConfirm('')}>Cancelar</button>
              <button disabled={busy} className="rounded-lg bg-red-700 p-2 text-white" onClick={() => save('delete', item)}>Sim, excluir</button>
            </> : <>
              <button disabled={busy} className="p-2" onClick={() => { edit(item); window.scrollTo({top:0,behavior:'smooth'}); }}>Editar</button>
              <button disabled={busy} className="rounded-lg border border-neutral-300 px-4 py-2" onClick={() => save('toggle', item)}>{item.active ? 'Desativar' : 'Reativar'}</button>
              <button disabled={busy} className="p-2 text-red-700" onClick={() => setConfirm(item.code)}>Excluir</button>
            </>}
          </div>
        </div>
      ); })}
    </section>
  );
}
