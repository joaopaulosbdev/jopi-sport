'use client';

import { useRef, useState, type FormEvent } from 'react';
import { formatCpf, validCpf } from '@/lib/cpf';
import type { Address } from '@/lib/delivery';

const style = 'mt-1 w-full rounded border border-neutral-500 bg-[#121415] px-3 py-2 text-white';

export default function AddressForm({ initial, recipient, busy, onSave, onCancel }: {
  initial?: Address; recipient: { name: string; cpf: string }; busy: boolean;
  onSave: (address: Address) => Promise<void>; onCancel?: () => void;
}) {
  const [name, setName] = useState(recipient.name);
  const [replaceCpf, setReplaceCpf] = useState(false);
  const [cpf, setCpf] = useState(formatCpf(recipient.cpf));
  const [cep, setCep] = useState(initial?.cep ?? '');
  const [street, setStreet] = useState(initial?.street ?? initial?.address ?? '');
  const [neighborhood, setNeighborhood] = useState(initial?.neighborhood ?? '');
  const [number, setNumber] = useState(initial?.number ?? '');
  const [complement, setComplement] = useState(initial?.complement ?? '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [message, setMessage] = useState('');
  const request = useRef(0);

  async function lookup(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    setCep(digits);
    const sequence = ++request.current;
    setMessage('');
    if (digits.length !== 8) return;
    setMessage('Consultando CEP…');
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (sequence !== request.current) return;
      if (data.erro) { setMessage('CEP não encontrado. Confira ou preencha o endereço manualmente.'); return; }
      setStreet(data.logradouro || '');
      setNeighborhood(data.bairro || '');
      setCity([data.localidade, data.uf].filter(Boolean).join(' / '));
      setMessage('Confira os dados e acrescente número e complemento.');
    } catch {
      if (sequence === request.current) setMessage('Não foi possível consultar o CEP. Preencha o endereço manualmente.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const recipientName = name.trim();
    const recipientCpf = cpf.replace(/\D/g, '');
    if (recipientName.length < 2 || recipientName.length > 120) {
      setMessage('Informe o nome do destinatário.');
      return;
    }
    if (recipientCpf && !validCpf(recipientCpf)) {
      setMessage('Confira o CPF do destinatário ou deixe o campo em branco.');
      return;
    }
    const cleanStreet = street.trim();
    const cleanNeighborhood = neighborhood.trim();
    const cleanNumber = number.trim();
    const cleanComplement = complement.trim();
    const data = { cep, street: cleanStreet, neighborhood: cleanNeighborhood, number: cleanNumber, complement: cleanComplement,
      address: [cleanStreet, cleanNumber, cleanNeighborhood, cleanComplement].filter(Boolean).join(', '), city: city.trim() };
    if (!/^\d{8}$/.test(data.cep) || !cleanStreet || !cleanNeighborhood || !cleanNumber || data.address.length < 5 || data.address.length > 240 || data.city.length < 2) {
      setMessage('Confira o CEP, rua, número, bairro e cidade. O endereço completo deve ter até 240 caracteres.');
      return;
    }
    await onSave({ ...data, recipientName, ...(recipientCpf && { recipientCpf }) });
  }

  return <form onSubmit={submit} className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Nome completo do destinatário<input required minLength={2} maxLength={120} autoComplete="shipping name" value={name} onChange={event => setName(event.target.value)} className={style} /></label>
      {recipient.cpf && !replaceCpf ? <div>
        <p>CPF do destinatário · final {recipient.cpf.slice(-2)}</p>
        <button type="button" className="text-sm underline" onClick={() => { setReplaceCpf(true); setCpf(''); }}>Alterar ou remover CPF</button>
      </div> : <label>CPF do destinatário <span className="text-neutral-300">(opcional)</span>
        <input inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" value={cpf} onChange={event => setCpf(formatCpf(event.target.value))} className={style} />
        <small className="block mt-1 text-neutral-300">Deixe em branco para salvar este endereço sem CPF. Você pode informá-lo na sacola. Entregas locais em Maceió dispensam esse dado.</small>
      </label>}
    </div>
    <label className="block">CEP<input required inputMode="numeric" autoComplete="postal-code" value={cep} onChange={event => void lookup(event.target.value)} maxLength={8} className={style} /></label>
    {message && <p role="status" className="text-sm text-neutral-300">{message}</p>}
    {initial && !initial.street && <p className="text-sm text-neutral-300">Seu endereço anterior aparece no campo Rua. Confira e distribua os dados nos campos antes de salvar.</p>}
    <label className="block">Rua<input required maxLength={120} autoComplete="address-line1" value={street} onChange={event => { request.current++; setStreet(event.target.value); }} className={style} /></label>
    <label className="block">Número<input required maxLength={30} placeholder="Número ou S/N" value={number} onChange={event => setNumber(event.target.value)} className={style} /></label>
    <label className="block">Bairro<input required maxLength={100} value={neighborhood} onChange={event => { request.current++; setNeighborhood(event.target.value); }} className={style} /></label>
    <label className="block">Complemento <span className="text-neutral-300">(opcional)</span><input maxLength={100} autoComplete="address-line2" value={complement} onChange={event => setComplement(event.target.value)} className={style} /></label>
    <label className="block">Cidade / UF<input required minLength={2} maxLength={120} autoComplete="address-level2" value={city} onChange={event => { request.current++; setCity(event.target.value); }} className={style} /></label>
    <button disabled={busy} className="rounded bg-[#FFD900] px-4 py-2 font-bold text-black disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar dados de entrega'}</button>
    {onCancel && <button type="button" onClick={onCancel} disabled={busy} className="ml-3 underline">Cancelar</button>}
  </form>;
}
