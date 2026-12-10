'use client';

import { useRef, useState, type FormEvent } from 'react';

export type Address = { address: string; city: string; cep: string };
const style = 'mt-1 w-full rounded border border-neutral-500 bg-[#121415] px-3 py-2 text-white';

export default function AddressForm({ initial, busy, onSave, onCancel }: { initial?: Address; busy: boolean; onSave: (address: Address) => Promise<void>; onCancel?: () => void }) {
  const [cep, setCep] = useState(initial?.cep ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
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
      setAddress([data.logradouro, data.bairro].filter(Boolean).join(', '));
      setCity([data.localidade, data.uf].filter(Boolean).join(' / '));
      setMessage('Confira os dados e acrescente número e complemento.');
    } catch {
      if (sequence === request.current) setMessage('Não foi possível consultar o CEP. Preencha o endereço manualmente.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = { cep, address: address.trim(), city: city.trim() };
    if (!/^\d{8}$/.test(data.cep) || data.address.length < 5 || data.city.length < 2) {
      setMessage('Confira o CEP, o endereço e a cidade.');
      return;
    }
    await onSave(data);
  }

  return <form onSubmit={submit} className="space-y-4">
    <label className="block">CEP<input required inputMode="numeric" autoComplete="postal-code" value={cep} onChange={event => void lookup(event.target.value)} maxLength={8} className={style} /></label>
    {message && <p role="status" className="text-sm text-neutral-300">{message}</p>}
    <label className="block">Rua, número, bairro e complemento<input required minLength={5} maxLength={240} autoComplete="street-address" value={address} onChange={event => { request.current++; setAddress(event.target.value); }} className={style} /></label>
    <label className="block">Cidade / UF<input required minLength={2} maxLength={120} autoComplete="address-level2" value={city} onChange={event => { request.current++; setCity(event.target.value); }} className={style} /></label>
    <button disabled={busy} className="rounded bg-[#FFD900] px-4 py-2 font-bold text-black disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar endereço'}</button>
    {onCancel && <button type="button" onClick={onCancel} disabled={busy} className="ml-3 underline">Cancelar</button>}
  </form>;
}
