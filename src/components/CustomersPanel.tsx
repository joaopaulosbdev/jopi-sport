'use client';

import { useEffect, useState } from 'react';
import { collection, getDocsFromServer, limit, orderBy, query, startAfter, type QueryDocumentSnapshot } from 'firebase/firestore';
import { ArrowLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { orderDatabase } from '@/lib/orders';
import OrdersPanel from './OrdersPanel';

type Customer = { uid: string; name: string; date: Date };
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const field = 'min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm font-normal';
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Maceio' });

export default function CustomersPanel() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, select] = useState<Customer>();
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState(0);
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading'|'ready'|'failed'>('loading');
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      const directory = collection(orderDatabase(), 'customerDirectory');
      const rows: Customer[] = [];
      let cursor: QueryDocumentSnapshot | undefined;
      while (active) {
        const snapshot = await getDocsFromServer(query(directory, orderBy('createdAt','desc'),
          ...(cursor ? [startAfter(cursor)] : []), limit(50)));
        if (!active) return;
        for (const doc of snapshot.docs) {
          const data = doc.data();
          rows.push({ uid: doc.id, name: data.firstName + ' ' + data.lastName, date: data.createdAt.toDate() });
        }
        if (snapshot.size < 50) break;
        cursor = snapshot.docs[snapshot.size - 1];
      }
      if (active) {
        setCustomers(rows);
        setNow(Date.now());
        setStatus('ready');
      }
    }
    load().catch(() => { if (active) setStatus('failed'); });
    return () => { active = false; };
  }, [attempt]);

  const term = normalize(search);
  const recent = (c: Customer, days: number) => now - c.date.getTime() <= days * 86400000;
  const filtered = customers.filter(c => (!period || recent(c, period)) && normalize(c.name).includes(term));
  if (sort === 'name') filtered.sort((a,b) => a.name.localeCompare(b.name, 'pt-BR'));
  if (sort === 'oldest') filtered.reverse();
  const pages = Math.ceil(filtered.length / 20);

  return <section className="my-6 space-y-4 text-black [color-scheme:light] print:hidden [&_button]:cursor-pointer [&_button]:disabled:opacity-50">
    {selected ? <>
      <button className="flex min-h-11 items-center gap-2 text-sm font-bold" onClick={()=>select(undefined)}><ArrowLeft size={18}/>Voltar aos clientes</button>
      <h2 className="text-xl font-bold [overflow-wrap:anywhere]">{selected.name}</h2>
      <p className="text-sm">Cadastro em {dateFormat.format(selected.date)}</p>
      <OrdersPanel key={selected.uid} customerUid={selected.uid}/>
    </> : <>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold sm:text-2xl">Clientes</h2>
        <button disabled={status==='loading'} onClick={()=>{setCustomers([]);setPage(0);setStatus('loading');setAttempt(a=>a+1);}}
          className="flex min-h-11 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-sm font-bold"><RefreshCw size={16}/>Atualizar</button>
      </div>
      {status==='loading' && <p role="status">Consultando cadastros…</p>}
      {status==='failed' && <p role="alert">Não foi possível consultar os clientes. Confira seu acesso e clique em Atualizar.</p>}
      {status==='ready' && <>
        <div className="grid grid-cols-2 gap-3">
          {['Cadastros concluídos','Últimos 30 dias'].map((label,i)=><div key={label} className="rounded-lg border border-neutral-200 border-l-4 border-l-[#FFD900] bg-white p-3">
            <p className="text-xs font-semibold text-neutral-600">{label}</p>
            <strong className="text-2xl">{i ? customers.filter(c=>recent(c,30)).length : customers.length}</strong>
          </div>)}
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs font-bold sm:grid-cols-[2fr_1fr_1fr] [&_label]:grid [&_label]:min-w-0 [&_label]:gap-1">
          <label className="col-span-2 sm:col-span-1">Buscar cliente
            <input type="search" autoComplete="off" className={field} placeholder="Nome ou sobrenome" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/>
          </label>
          <label>Cadastro<select className={field} value={period} onChange={e=>{setPeriod(Number(e.target.value));setPage(0);}}>
            <option value="0">Todo o período</option>{[7,30,90].map(d=><option key={d} value={d}>Últimos {d} dias</option>)}
          </select></label>
          <label>Ordenar por<select className={field} value={sort} onChange={e=>{setSort(e.target.value);setPage(0);}}>
            <option value="recent">Mais recentes</option><option value="oldest">Mais antigos</option><option value="name">Nome A–Z</option>
          </select></label>
        </div>
        <p role="status" className="text-sm text-neutral-600">{filtered.length ? filtered.length===1 ? '1 cliente' : filtered.length+' clientes' : 'Nenhum cliente encontrado.'}</p>
        <ul className="divide-y divide-neutral-200 rounded-lg bg-white">
          {filtered.slice(page*20,page*20+20).map(c=><li key={c.uid}>
            <button onClick={()=>select(c)} className="flex w-full items-center justify-between gap-2 rounded-lg p-3 text-left hover:bg-yellow-50">
              <span className="min-w-0 text-sm [overflow-wrap:anywhere]"><strong>{c.name}</strong>
                <span className="mt-1 block text-xs text-neutral-600">{dateFormat.format(c.date)}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-xs font-bold">Ver pedidos <ChevronRight size={16}/></span>
            </button>
          </li>)}
        </ul>
        {pages>1 && <div className="flex items-center justify-between text-sm font-bold [&_button]:min-h-11">
          <button disabled={!page} onClick={()=>setPage(page-1)}>Anterior</button>{page+1} de {pages}
          <button disabled={page+1===pages} onClick={()=>setPage(page+1)}>Próxima</button>
        </div>}
      </>}
    </>}
  </section>;
}
