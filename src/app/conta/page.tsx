"use client";

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { deleteField, doc, getDocFromServer, getFirestore, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { formatCustomerPhone, getCustomerAuth } from '@/lib/customerAuth';

import CustomerOrders from '@/components/CustomerOrders';

type Address = { address: string; city: string; cep: string };
type Profile = { firstName: string; lastName: string; phone: string; defaultAddress?: Address };

const inputStyle = 'mt-1 w-full rounded border border-neutral-500 bg-[#121415] px-3 py-2 text-white';
const buttonStyle = 'rounded bg-[#FFD900] px-4 py-2 font-bold text-black disabled:opacity-50';

export default function AccountPage() {
  const [available, setAvailable] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState('');
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<'profile' | 'orders'>('profile');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const auth = getCustomerAuth();
    if (!auth) { setAvailable(false); return; }
    let generation = 0;
    const unsubscribe = onAuthStateChanged(auth, account => {
      const current = ++generation;
      setUser(account);
      setProfile(null);
      setEditing(false);
      setTab('profile');
      setProfileError('');
      setLoading(Boolean(account));
      if (!account) return;
      if (!account.email || !account.emailVerified) {
        setProfileError('Entre com uma conta Google que tenha um e-mail verificado.');
        setLoading(false);
        return;
      }
      const ref = doc(getFirestore(auth.app), 'customers', account.uid);
      void getDocFromServer(ref).then(snapshot => {
        if (current === generation) setProfile(snapshot.exists() ? snapshot.data() as Profile : null);
      }).catch(() => {
        if (current === generation) setProfileError('Não foi possível consultar seu cadastro.');
      }).finally(() => {
        if (current === generation) setLoading(false);
      });
    });
    return () => { generation++; unsubscribe(); };
  }, [attempt]);

  async function enter() {
    const auth = getCustomerAuth();
    if (!auth || busy) return;
    setError('');
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        setError(code === 'auth/popup-blocked'
          ? 'Permita a abertura da janela do Google e tente novamente.'
          : 'Não foi possível entrar com o Google. Tente novamente.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const auth = getCustomerAuth();
    if (!auth || !user?.emailVerified || busy) return;
    const form = new FormData(event.currentTarget);
    const firstName = String(form.get('firstName') ?? '').trim();
    const lastName = String(form.get('lastName') ?? '').trim();
    const digits = phone.replace(/\D/g, '');
    const address = String(form.get('address') ?? '').trim();
    const city = String(form.get('city') ?? '').trim();
    const cep = String(form.get('cep') ?? '').replace(/\D/g, '');
    if (!firstName || !lastName || !/^[1-9]\d{9,10}$/.test(digits)) {
      setError('Preencha nome, sobrenome e um telefone com DDD.');
      return;
    }
    if ((address || city || cep) && (address.length < 5 || city.length < 2 || !/^\d{8}$/.test(cep))) {
      setError('Confira o endereço, a cidade/UF e o CEP com oito dígitos.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const ref = doc(getFirestore(auth.app), 'customers', user.uid);
      const details = { firstName, lastName, phone: digits, ...(address ? { defaultAddress: { address, city, cep } } : {}) };
      if (profile) await updateDoc(ref, { ...details, defaultAddress: details.defaultAddress ?? deleteField() });
      else await setDoc(ref, { ...details, createdAt: serverTimestamp() });
      setProfile(details);
      setEditing(false);
    } catch {
      setError('Não foi possível salvar o cadastro. Confira a conexão e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  const [firstName, ...familyNames] = (user?.displayName ?? '').trim().split(/\s+/);
  return (
    <section className="mx-auto my-10 w-full max-w-md rounded-lg border border-neutral-700 bg-[#1e2021] p-6 text-white">
      <h1 className="mb-4 text-2xl font-bold">Minha conta</h1>
      {profile && <nav aria-label="Minha conta" className="mb-4 flex gap-4 border-b border-neutral-600">
        <button type="button" className={tab === 'profile' ? 'pb-2 font-bold text-[#FFD900]' : 'pb-2'} aria-pressed={tab === 'profile'} disabled={busy} onClick={() => { setTab('profile'); setEditing(false); setError(''); }}>Perfil</button>
        <button type="button" className={tab === 'orders' ? 'pb-2 font-bold text-[#FFD900]' : 'pb-2'} aria-pressed={tab === 'orders'} disabled={busy} onClick={() => { setTab('orders'); setEditing(false); setError(''); }}>Pedidos</button>
      </nav>}
      {error && <p role="alert" className="mb-4 text-red-300">{error}</p>}
      {!available ? <p role="alert">A conta está temporariamente indisponível.</p> : loading ? (
        <p role="status">Carregando conta…</p>
      ) : !user ? (
        <button type="button" className={buttonStyle} disabled={busy} onClick={enter}>{busy ? 'Conectando…' : 'Continuar com Google'}</button>
      ) : profileError ? (
        <div className="space-y-3">
          <p role="alert">{profileError}</p>
          {user.emailVerified && <button type="button" className={buttonStyle} onClick={() => setAttempt(value => value + 1)}>Tentar novamente</button>}
        </div>
      ) : profile && tab === 'orders' ? (
        <CustomerOrders key={user.uid} uid={user.uid} />
      ) : profile && !editing ? (
        <div className="space-y-3">
          <p>Olá, {profile.firstName} {profile.lastName}.</p>
          <p>{user.email}</p>
          <p>{formatCustomerPhone(profile.phone)}</p>
          <div><p className="font-bold">Endereço padrão</p>{profile.defaultAddress ? <p>{profile.defaultAddress.address}, {profile.defaultAddress.city} — CEP {profile.defaultAddress.cep}</p> : <p className="text-neutral-300">Nenhum endereço cadastrado.</p>}</div>
          <button type="button" className={buttonStyle} onClick={() => {
            setPhone(formatCustomerPhone(profile.phone));
            setEditing(true);
          }}>Editar perfil</button>
          <Link className="ml-3 inline-block text-[#FFD900] underline" href="/">Voltar à loja</Link>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <h2 className="font-bold">{profile ? 'Editar perfil' : 'Complete seu cadastro'}</h2>
          <p className="break-words text-sm text-neutral-300">{user.email}</p>
          <label className="block">Nome<input name="firstName" required maxLength={80} defaultValue={profile?.firstName ?? firstName} autoComplete="given-name" className={inputStyle} /></label>
          <label className="block">Sobrenome<input name="lastName" required maxLength={100} defaultValue={profile?.lastName ?? familyNames.join(' ')} autoComplete="family-name" className={inputStyle} /></label>
          <label className="block">Telefone com DDD<input name="phone" type="tel" autoComplete="tel-national" required placeholder="(82) 99999-0000" value={phone} onChange={event => setPhone(formatCustomerPhone(event.target.value))} className={inputStyle} /></label>
          <fieldset className="space-y-3"><legend className="font-bold">Endereço padrão</legend>
            <label className="block">Rua, número, bairro e complemento<input name="address" maxLength={240} defaultValue={profile?.defaultAddress?.address ?? ''} autoComplete="street-address" className={inputStyle} /></label>
            <label className="block">Cidade / UF<input name="city" maxLength={120} defaultValue={profile?.defaultAddress?.city ?? ''} autoComplete="address-level2" className={inputStyle} /></label>
            <label className="block">CEP<input name="cep" inputMode="numeric" maxLength={9} defaultValue={profile?.defaultAddress?.cep ?? ''} autoComplete="postal-code" className={inputStyle} /></label>
          </fieldset>
          <button disabled={busy} className={buttonStyle}>{busy ? 'Salvando…' : profile ? 'Salvar alterações' : 'Concluir cadastro'}</button>
          {profile && <button type="button" className="ml-3 underline" disabled={busy} onClick={() => { setEditing(false); setError(''); }}>Cancelar</button>}
        </form>
      )}
      {user && <button type="button" disabled={busy} className="mt-5 text-sm underline" onClick={async () => {
        const auth = getCustomerAuth();
        if (!auth) return;
        try { await signOut(auth); setError(''); setPhone(''); }
        catch { setError('Não foi possível sair da conta. Tente novamente.'); }
      }}>Sair da conta</button>}
    </section>
  );
}
