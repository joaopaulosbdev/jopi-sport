"use client";

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ContactRound, Package, MapPin, LogOut } from 'lucide-react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { deleteField, doc, getDocFromServer, getFirestore, serverTimestamp, writeBatch, updateDoc } from 'firebase/firestore';
import { formatCustomerPhone, getCustomerAuth } from '@/lib/customerAuth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { formatCpf, validCpf } from '@/lib/cpf';
import AddressForm from '@/components/AddressForm';
import { recipientFor, type Address, type CustomerProfile as Profile } from '@/lib/delivery';

import CustomerOrders from '@/components/CustomerOrders';


const inputStyle = 'mt-2 w-full rounded border border-[#484b4d] bg-[#121415] px-3 py-3 text-white focus:border-[#FFD900] focus:outline-none';
const buttonStyle = 'rounded bg-[#FFD900] px-4 py-2 font-bold text-black disabled:opacity-50';

export default function AccountPage() {
  const available = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<(Profile & { createdAt?: import('firebase/firestore').Timestamp }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [addressSlot,setAddressSlot] = useState<'defaultAddress' | 'secondaryAddress'>('defaultAddress');
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<'profile' | 'address' | 'orders'>('profile');
  const [replaceCpf, setReplaceCpf] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const auth = getCustomerAuth();
    if (!auth) return;
    let generation = 0;
    const unsubscribe = onAuthStateChanged(auth, account => {
      const current = ++generation;
      setAddressSlot('defaultAddress');
      setUser(account);
      setReplaceCpf(false);
      setNotice('');
      setProfile(null);
      setEditing(false);
      const params = new URLSearchParams(window.location.search);
      setTab(params.has('order_nsu') || params.has('pedidos') ? 'orders' : params.has('endereco') ? 'address' : 'profile');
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
    setNotice('');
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
    const digits = String(form.get('phone') ?? '').replace(/\D/g, '');
    const cpf = profile?.cpf && !replaceCpf ? profile.cpf : String(form.get('cpf') ?? '').replace(/\D/g, '');
    if (cpf && !validCpf(cpf)) {
      setError('Confira o CPF informado ou deixe o campo em branco.');
      return;
    }
    if (!firstName || !lastName || !/^[1-9]\d{9,10}$/.test(digits)) {
      setError('Preencha nome, sobrenome e um telefone com DDD.');
      return;
    }
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const ref = doc(getFirestore(auth.app), 'customers', user.uid);
      const details = { firstName, lastName, phone: digits };
      const batch = writeBatch(ref.firestore);
      const directory = doc(ref.firestore, 'customerDirectory', user.uid);
      if (profile) {
        batch.update(ref, { ...details, ...(cpf !== (profile.cpf ?? '') && { cpf: cpf || deleteField() }) });
        batch.set(directory, { firstName, lastName, ...(profile.createdAt && {createdAt: profile.createdAt}) }, { merge: true });
      } else {
        const createdAt = serverTimestamp();
        batch.set(ref, { ...details, ...(cpf && { cpf }), createdAt });
        batch.set(directory, { firstName, lastName, createdAt });
      }
      await batch.commit();
      setProfile({ ...profile, ...details, cpf });
      setReplaceCpf(false);
      window.dispatchEvent(new Event('jopi-profile-saved'));
      setNotice('Cadastro salvo.');
      setEditing(false);
    } catch {
      setError('Não foi possível salvar o cadastro. Confira a conexão e tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function saveAddress(address: Address) {
    const auth = getCustomerAuth();
    if (!auth || !user || !profile || busy) return;
    setNotice('');
    setBusy(true);
    setError('');
    try {
      await updateDoc(doc(getFirestore(auth.app), 'customers', user.uid), { [addressSlot]: address });
      setProfile({ ...profile, [addressSlot]: address });
      setNotice('Dados de entrega salvos.');
      setEditing(false);
    } catch { setError('Não foi possível salvar o endereço. Tente novamente.'); }
    finally { setBusy(false); }
  }

  const [firstName, ...familyNames] = (user?.displayName ?? '').trim().split(/\s+/);
  const sections = [
    { id: 'profile', label: 'Meu cadastro', icon: ContactRound },
    { id: 'orders', label: 'Meus pedidos', icon: Package },
    { id: 'address', label: 'Dados para entrega', icon: MapPin },
  ] as const;

  async function leave() {
    const auth = getCustomerAuth();
    if (!auth) return;
    try { await signOut(auth); setError(''); }
    catch { setError('Não foi possível sair da conta. Tente novamente.'); }
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 page-spacing text-white lg:px-12">
      <Link href="/" className="mb-3 inline-flex items-center gap-2 text-sm text-neutral-300 hover:text-[#FFD900]">
        <ArrowLeft size={16} aria-hidden /> Voltar à loja
      </Link>
      <h1 className="mb-5 text-[22px] font-black tracking-tight sm:text-3xl">Minha conta</h1>
      <div className={profile ? 'grid items-start gap-4 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-6' : 'max-w-xl'}>
        {profile && <nav aria-label="Minha conta" className="grid grid-cols-2 gap-1 rounded-lg border border-[#333537] bg-[#1e2021] p-2 md:grid-cols-1">
          {sections.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={tab === id} disabled={busy}
            onClick={() => { setTab(id); setEditing(false); setError(''); setNotice(''); }}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded px-3 text-left text-sm font-bold ${tab === id ? 'bg-[#FFD900] text-[#121415]' : 'text-neutral-200 hover:bg-[#303234]'}`}>
            <Icon size={18} aria-hidden />{label}
          </button>)}
          <button type="button" disabled={busy} onClick={leave} className="flex min-h-11 cursor-pointer items-center gap-2 rounded px-3 text-sm text-neutral-300 hover:bg-[#303234] md:mt-2 md:border-t md:border-[#333537]">
            <LogOut size={18} aria-hidden /> Sair da conta
          </button>
        </nav>}
        <div className="min-w-0 rounded-lg border border-[#333537] bg-[#1e2021] p-4 sm:p-7">
          {profile && <h2 className="mb-5 border-b border-[#383a3c] pb-4 text-xl font-bold">{sections.find(section => section.id === tab)?.label}</h2>}
          {notice && <p role="status" className="mb-4 text-sm text-[#FFD900]">{notice}</p>}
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
      ) : profile && tab === 'address' ? (
        <div className="space-y-4">{(['defaultAddress','secondaryAddress'] as const).map(slot => {
          if (slot === 'secondaryAddress' && !profile.defaultAddress) return null;
          const address = profile[slot];
          const recipient = !address && slot === 'secondaryAddress' ? { name: '', cpf: '' } : recipientFor(profile, address);
          return <section key={slot} className="space-y-2">
            <h2 className="font-bold">{slot === 'defaultAddress' ? 'Endereço padrão' : 'Endereço secundário'}</h2>
            {(editing && addressSlot === slot) || (!profile.defaultAddress && slot === 'defaultAddress') ?
              <AddressForm initial={address} recipient={recipient} busy={busy} onSave={saveAddress} onCancel={profile.defaultAddress ? () => setEditing(false) : undefined}/> :
              <>{address && <p><strong>{recipient.name}</strong>{recipient.cpf && <span className="text-sm text-neutral-300"> · CPF final {recipient.cpf.slice(-2)}</span>}<br/>{address.address}<br/>{address.city} · CEP {address.cep}</p>}
              <button type="button" disabled={busy} className={buttonStyle} onClick={()=>{setAddressSlot(slot);setEditing(true);setError('');setNotice('');}}>{address ? 'Editar dados de entrega' : 'Adicionar endereço secundário'}</button></>}
          </section>;
        })}          <Link href="/carrinho/" className="block text-[#FFD900] underline">Ir para a sacola</Link>
        </div>
      ) : (
        <form key={user.uid} onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          {!profile && <h2 className="text-xl font-bold sm:col-span-2">Complete seu cadastro</h2>}
          <label className="block">Nome<input name="firstName" required maxLength={80} defaultValue={profile?.firstName ?? firstName} autoComplete="given-name" className={inputStyle} /></label>
          <label className="block">Sobrenome<input name="lastName" required maxLength={100} defaultValue={profile?.lastName ?? familyNames.join(' ')} autoComplete="family-name" className={inputStyle} /></label>
          <label className="block">Telefone com DDD<input name="phone" type="tel" autoComplete="tel-national" required placeholder="(82) 99999-0000" defaultValue={formatCustomerPhone(profile?.phone ?? '')} onChange={event => { event.currentTarget.value = formatCustomerPhone(event.currentTarget.value); }} className={inputStyle} /></label>
          <div>
            {profile?.cpf && !replaceCpf ? <>
              <p>CPF salvo · final {profile.cpf.slice(-2)}</p>
              <button type="button" className="text-sm underline" onClick={() => setReplaceCpf(true)}>Alterar ou remover CPF</button>
            </> : <>
              <label htmlFor="perfil-cpf">CPF (opcional)</label>
              <input id="perfil-cpf" name="cpf" inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" aria-describedby="cpf-ajuda"
                onChange={event => { event.currentTarget.value = formatCpf(event.currentTarget.value); }} className={inputStyle} />
              {profile?.cpf && <p className="text-sm">Para remover o CPF do perfil, deixe em branco e salve.</p>}
            </>}
            <p id="cpf-ajuda" className="mt-2 text-sm text-neutral-300">Você pode informar o CPF só na sacola. Salvar aqui facilita envios futuros. Os endereços e pedidos já salvos mantêm seus próprios dados.</p>
          </div>
          <dl className="sm:col-span-2"><dt className="text-sm text-neutral-300">E-mail da conta Google</dt><dd className="mt-1 break-words">{user.email}</dd></dl>
          <div className="mt-2 flex justify-end border-t border-[#383a3c] pt-4 sm:col-span-2">
            <button disabled={busy} className={buttonStyle}>{busy ? 'Salvando…' : profile ? 'Salvar alterações' : 'Concluir cadastro'}</button>
          </div>
        </form>
      )}
      {user && !profile && <button type="button" onClick={leave} disabled={busy} className="mt-4 text-sm underline">Sair da conta</button>}
        </div>
      </div>
      <aside className="mt-6 rounded-lg border border-[#333537] bg-[#1e2021] px-5 py-4 text-sm leading-relaxed">
        <strong className="text-[#FFD900]">Códigos de RASTREAMENTO:</strong>{' '}
        Informamos o código na manhã seguinte ao envio. Para pedidos enviados na sexta-feira, o código será informado na segunda-feira pela manhã.
      </aside>
    </section>
  );
}
