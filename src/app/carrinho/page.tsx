'use client';
import { productTitle } from '@/lib/productTitle';
import { formatCpf, validCpf } from '@/lib/cpf';
import {measureCart,rememberCheckout} from '@/lib/metrics';
import { paymentLink } from '@/lib/paymentLink';
import { shippingPreview, fetchShippingOptions, useShippingOptions } from '@/lib/shippingPreview';
import CatalogPhoto from '@/components/CatalogPhoto';
import { displayOrderNumber } from '@/lib/orderNumber';
import { stockLimitMessage } from '@/lib/stockMessage';

import React, { useState } from 'react';
import { AvailabilityBadge } from '@/components/ProductBadges';
import { MIXED_CART, PREORDER_TERM, PREORDER_FEE_INFO, preorderWindow, preorderShipping, FREE_SHIPPING_QUANTITY, money, orderDatabase, orderAmounts, placeOrder, prepareLines } from '@/lib/orders';
import { formatCustomerPhone, getCustomerAuth } from '@/lib/customerAuth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { recipientFor, type CustomerProfile } from '@/lib/delivery';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import Link from 'next/link';
import { useStore } from '@/contexts/StoreContext';
import { 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  ArrowLeft, 
  Truck, 
  CalendarDays,
  Check,
  Zap
} from 'lucide-react';

const LOCAL_DELIVERY = 'Entrega local em Maceió';

function PreorderDelivery() {
  const [estimate, setEstimate] = useState(() => preorderWindow());
  React.useEffect(() => {
    const refresh = () => setEstimate(preorderWindow());
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return (
    <section aria-label="Entrega sob encomenda" className="space-y-3 border-t border-neutral-700 pt-4 text-sm">
      <p className="flex items-center gap-2 font-bold text-white">
        <Truck aria-hidden size={18} className="shrink-0 text-[#FF75CA]" />
        Frete grátis para todo o Brasil
      </p>
      <div className="flex items-start gap-2">
        <CalendarDays aria-hidden size={18} className="mt-0.5 shrink-0 text-[#FF75CA]" />
        <div>
          <h4 className="font-bold text-white">Previsão de entrega</h4>
          <p className="mt-1 font-semibold text-[#FF9BD9]">{estimate}</p>
          <p className="mt-1 text-xs text-neutral-300">Estimativa para pagamento confirmado hoje.</p>
        </div>
      </div>
    </section>
  );
}

export default function CartPage() {
  const { cart: savedCart, products, stock, removeFromCart, updateQuantity, clearCart } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Pix' | 'Cartao'>('Pix');
  const [coupon, setCoupon] = useState('');
  const [couponApplied, setCouponApplied] = useState(0);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [couponError, setCouponError] = useState('');
  const appliedCode = couponApplied ? coupon : '';
  const [campaign, setCampaign] = useState('');
  const [useSavedCpf, setUseSavedCpf] = useState(false);
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stockWarning, setStockWarning] = useState<{ productId: string; message: string } | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(isFirebaseConfigured() ? null : false);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const { defaultAddress, secondaryAddress } = profile ?? {};
  const [useSecondary,setUseSecondary] = useState(false);
  const savedAddress = useSecondary ? secondaryAddress : defaultAddress;
  function chooseAddress(customer: CustomerProfile, secondary: boolean) {
    const recipient = recipientFor(customer, secondary ? customer.secondaryAddress : customer.defaultAddress);
    setUseSecondary(secondary);
    setCustomerName(recipient.name);
    setUseSavedCpf(validCpf(recipient.cpf));
    setCpf(formatCpf(recipient.cpf));
    setError('');
  }
  const [addressStatus, setAddressStatus] = useState<'loading' | 'ready' | 'error'>(isFirebaseConfigured() ? 'loading' : 'error');
  const [step, setStep] = useState(0);
  const historyDepth = React.useRef(0);
  function rememberDelivery() {
    sessionStorage.setItem('jopi_resume_delivery', '1');
  }
  React.useEffect(() => {
    const auth = getCustomerAuth();
    if (!auth) return;
    let generation = 0;
    const unsubscribe = onAuthStateChanged(auth, account => {
      if (sessionStorage.getItem('jopi_resume_delivery')) {
        sessionStorage.removeItem('jopi_resume_delivery');
        window.history.pushState({ jopiCheckout: 1 }, '', window.location.href);
        historyDepth.current = 1;
        setStep(1);
      }
      const current = ++generation;
      setSignedIn(Boolean(account?.emailVerified));
      setProfile(null); setUseSecondary(false); setUseSavedCpf(false); setCpf(''); setPhone(''); setCustomerName('');
      setAddressStatus('loading');
      if (!account?.emailVerified) { setAddressStatus('ready'); return; }
      void getDocFromServer(doc(getFirestore(auth.app), 'customers', account.uid)).then(snapshot => {
        if (current !== generation) return;
        if (snapshot.exists()) {
          const customer = snapshot.data() as CustomerProfile;
          setProfile(customer);
          setPhone(formatCustomerPhone(customer.phone));
          chooseAddress(customer, false);
        }
        setAddressStatus('ready');
      }).catch(() => { if (current === generation) setAddressStatus('error'); });
    });
    return () => { generation++; unsubscribe(); };
  }, []);
  const progress = React.useRef<HTMLElement>(null);
  const [receipt, setReceipt] = useState('');
  const submitting = React.useRef(false);
  React.useEffect(() => {
    if (receipt) return;
    const cartPath = window.location.pathname;
    const restore = (event: PopStateEvent) => {
      if (window.location.pathname !== cartPath) return;
      const depth = event.state?.jopiCheckout;
      historyDepth.current = depth === 1 || depth === 2 ? depth : 0;
      // Avançar pelo navegador também deve passar pela validação da entrega.
      setStep(historyDepth.current ? 1 : 0);
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [receipt]);
  function navigateStep(next: number) {
    if (next > historyDepth.current) {
      window.history.pushState({ jopiCheckout: next }, '', window.location.href);
      historyDepth.current = next;
    } else if (next < historyDepth.current) {
      window.history.go(next - historyDepth.current);
    }
    setError('');
    setStep(next);
    progress.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  const cart = savedCart.map(item => {
    const product = products.find(product => product.id === item.product.id);
    const current = { ...item, product: product ?? { ...item.product, images: [] } };
    try { const [line] = prepareLines([current], products); return {...current, unitPrice: line.unitCents / 100}; }
    catch { return current; }
  });
  const hasPreorder = cart.some(item => !item.product.isReadyDelivery);
  const mixed = hasPreorder && cart.some(item => item.product.isReadyDelivery);
  const preorder = hasPreorder && !mixed;
  const exceedsStock = cart.some(item => item.product.isReadyDelivery && cart.filter(line => line.product.id === item.product.id)
    .reduce((total, line) => total + line.quantity, 0) > (stock[item.product.id] ?? 0));
  const currentStep = mixed || exceedsStock ? 0 : step;
  const amounts = orderAmounts(cart.map(i => ({quantity:i.quantity, unitCents:Math.round(i.unitPrice*100)})), paymentMethod, appliedCode, preorder ? 4 : 3, couponApplied);
  const cartTotal = amounts.subtotal / 100;

  const [testCep, setTestCep] = useState<string | null>(null);
  const estimateByCep = shippingPreview || !savedAddress;
  const cep = estimateByCep ? testCep ?? '' : savedAddress.cep;
  // O prefixo só evita consultas fora de AL. O servidor confirma o município pelo CEP.
  const checkLocalPreorder = preorder && !estimateByCep && cep.startsWith('57');
  const quotes = useShippingOptions(!hasPreorder || checkLocalPreorder ? cep : '', amounts.quantity);
  const awaitingCity = checkLocalPreorder && !quotes.selected;
  const freight = preorder ? { ...quotes, selected: preorderShipping(amounts.quantity) } : quotes;
  const importFee = freight.selected?.importFeeCents ?? 0;
  const localDelivery = quotes.selected?.name === LOCAL_DELIVERY;
  const remaining = Math.max(0, FREE_SHIPPING_QUANTITY - amounts.quantity);
  const freeShippingReached = amounts.freeShipping || freight.selected?.cents === 0;
  const progressPercent = freeShippingReached ? 100 : Math.min(100, Math.round((amounts.quantity / FREE_SHIPPING_QUANTITY) * 100));

  const finalTotal = (amounts.total + importFee + (freight.selected?.cents ?? 0)) / 100;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkingCoupon || busy) return;
    setCouponError('');
    if (couponApplied) {
      setCouponApplied(0);
      setCoupon('');
      return;
    }
    const code = coupon.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return setCouponError('Confira o código do cupom.');
    setCheckingCoupon(true);
    try {
      const auth = getCustomerAuth();
      await auth?.authStateReady();
      const data = (await getDocFromServer(doc(auth ? getFirestore(auth.app) : orderDatabase(), 'coupons', code))).data();
      if (!data?.active) return setCouponError('Cupom inválido ou desativado.');
      if (data.once && !auth?.currentUser) return setCouponError('Entre na sua conta para usar este cupom individual.');
      setCampaign(data.campaign);
      setCoupon(code);
      setCouponApplied(data.percent);
    } catch (err) {
      if (err instanceof Error && 'code' in err && err.code === 'permission-denied') return setCouponError('Cupom vencido, esgotado ou já usado pela sua conta.');
      setCouponError('Não foi possível consultar o cupom. Tente novamente.');
    } finally { setCheckingCoupon(false); }
  };

  async function openPayment(id: string) {
    try {
      window.location.assign(await paymentLink(id));
    } catch {
      setError('Não foi possível abrir a InfinitePay. Seu pedido já está salvo. Tente novamente ou consulte Meus pedidos.');
    }
  }

  async function retryPayment() {
    if (!receipt || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await openPayment(receipt);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  const submitOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (mixed || exceedsStock || checkingCoupon || submitting.current) return;
    if (currentStep === 0) { measureCart('begin_checkout',cart); return navigateStep(1); }
    if (awaitingCity || shippingPreview) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      if (!signedIn || addressStatus !== 'ready' || !savedAddress) throw new Error('Entre na sua conta e cadastre um endereço padrão para continuar.');
      const cpfDigits = cpf.replace(/\D/g, '');
      if (!localDelivery && !validCpf(cpfDigits)) throw new Error('Confira o CPF do destinatário.');
      const delivery = {name:customerName.trim(), city:savedAddress.city, address:savedAddress.address,
        ...(localDelivery ? {} : {cpf:cpfDigits}), phone:phone.replace(/\D/g,''), cep:savedAddress.cep};
      if (delivery.name.length < 2 || delivery.city.length < 2 || delivery.address.length < 5 || !/^[0-9]{8}$/.test(delivery.cep) || !/^[0-9]{10,13}$/.test(delivery.phone))
        throw new Error('Confira nome, telefone com DDD, endereço, cidade/UF e CEP.');
      const lines = prepareLines(cart,products);
      if (!freight.selected) throw new Error('Selecione uma opção de entrega.');
      if (currentStep === 1) return navigateStep(2);
      const verified = !preorder || localDelivery ? await fetchShippingOptions(delivery.cep, amounts.quantity) : [];
      if (preorder && localDelivery && !verified.some(option => option.name === LOCAL_DELIVERY)) {
        navigateStep(1);
        quotes.retry();
        throw new Error('A entrega local mudou. Confira o endereço antes de continuar.');
      }
      const current = preorder ? [preorderShipping(amounts.quantity)] : verified;
      const selected = current.find(option => option.name === freight.selected.name &&
        option.cents === freight.selected.cents && option.days === freight.selected.days);
      if (!selected) {
        navigateStep(1);
        freight.retry();
        throw new Error('A cotação mudou. Confira a entrega e o novo total antes de confirmar.');
      }
      const result = await placeOrder(lines, delivery, paymentMethod, appliedCode, selected, couponApplied, campaign);

      rememberCheckout(result.id);
      measureCart('add_payment_info',cart,paymentMethod);
      setCpf('');
      setProfile(null);
      clearCart();
      localStorage.removeItem('jopi_cart');
      setReceipt(result.id);
      localStorage.removeItem(result.pendingKey);
      await openPayment(result.id);
    } catch (err) {
      setError(err instanceof Error && !('code' in err) ? err.message : 'O pedido não foi confirmado. Confira a conexão, os preços e a disponibilidade e tente novamente.');
    } finally { submitting.current = false; setBusy(false); }
  };

  if (receipt) return <section className="max-w-xl mx-auto page-spacing px-4 space-y-4">
    <h1 className="text-[22px] sm:text-3xl font-black">Pedido recebido</h1>
    <p className="font-mono text-[#FFD900] break-words">{displayOrderNumber(receipt)}</p>
    {error ? <>
      <p role="alert" className="text-red-300">{error}</p>
      <button type="button" className="w-full bg-[#FFD900] text-black py-3 font-bold" disabled={busy} onClick={retryPayment}>
        Tentar abrir pagamento novamente
      </button>
    </> : <p role="status">Abrindo o pagamento na InfinitePay…</p>}
    <Link className="block py-3 underline" href="/conta/?pedidos=1">Ver pedido e continuar pagamento</Link>
  </section>;

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 lg:px-12 page-spacing text-center">
        <div className="bg-[#1e2021] border border-[#333537] p-5 sm:p-8 max-w-lg mx-auto shadow-2xl">
          <div className="w-16 h-16 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center mx-auto mb-4">
            <ShoppingBag size={32} />
          </div>
          <h1 className="text-2xl font-bold uppercase text-white font-headline-md mb-2">
            Sua sacola está vazia
          </h1>
          <p className="text-sm text-[#c6c9ac] mb-8">
            Você ainda não adicionou nenhum manto à sua sacola. Explore os últimos lançamentos!
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-[#FFD900] text-[#121415] hover:bg-white font-black uppercase text-xs tracking-wider px-8 py-3.5 shadow-[0_0_20px_rgba(255, 217, 0,0.3)] transition-all"
          >
            <span>Explorar Mantos</span>
            <Zap size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <fieldset disabled={busy} className="min-w-0">
    <div className="max-w-7xl mx-auto px-4 lg:px-12 page-spacing">
      
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          {currentStep === 0 ? (
            <Link href="/" aria-label="Voltar para a loja" className="p-2 hover:text-[#FFD900]"><ArrowLeft size={18} /></Link>
          ) : (
            <button type="button" aria-label="Voltar à etapa anterior" className="p-2 hover:text-[#FFD900]" onClick={() => navigateStep(currentStep - 1)}><ArrowLeft size={18} /></button>
          )}
          <h1 className="text-xl sm:text-3xl font-black uppercase tracking-tight text-white font-headline-md">
            Minha sacola ({amounts.quantity})
          </h1>
        </div>
        {currentStep === 0 && <button type="button" onClick={clearCart} className="text-xs text-[#ffb4ab] hover:underline flex items-center gap-1 py-2">
          <Trash2 size={13} /> Esvaziar<span className="hidden sm:inline">sacola</span>
        </button>}
      </div>
      <nav ref={progress} tabIndex={-1} aria-label="Etapas da compra" className="grid grid-cols-3 mb-5 bg-[#1e2021] outline-none">
        {['Revisão', 'Entrega', 'Pagamento'].map((label, index) => (
          <button key={label} type="button" disabled={index >= currentStep}
            aria-current={index === currentStep ? 'step' : undefined}
            onClick={() => navigateStep(index)}
            className={`flex min-h-12 items-center justify-center gap-1 sm:gap-2 border-b-2 text-xs sm:text-sm font-bold ${index === currentStep ? 'border-[#FFD900] text-[#FFD900]' : index < currentStep ? 'border-[#FFD900]/40 text-white hover:bg-white/5' : 'border-transparent text-neutral-400'}`}>
            <span className="grid size-5 sm:size-6 place-items-center rounded-full border text-[11px]">
              {index < currentStep ? <Check size={13} aria-label="Concluída" /> : index + 1}
            </span>
            {label}
          </button>
        ))}
      </nav>

      {currentStep === 0 && <div aria-live="polite">
      {mixed ? <div role="alert" className="border-l-4 border-[#FF5050] bg-[#35191B] p-4 mb-5 text-sm text-[#FFE4E4]">
        <strong className="text-[#FF8989]">Separe sua compra em dois pedidos</strong><p className="mt-1">{MIXED_CART}</p>
      </div> : preorder ? <div className="border-l-4 border-[#FF48BC] bg-[#321626] p-4 mb-5 text-sm text-[#FFE1F3]">
        <strong className="text-[#FF91D5]">Sob encomenda</strong>
        <p className="mt-1">{PREORDER_TERM}</p><p className="mt-1">{PREORDER_FEE_INFO}</p>
      </div> : (
      <div className="bg-[#1e2021] border border-[#333537] p-4 mb-5 md:mb-6">
        <div className="flex items-center justify-between text-xs font-mono font-bold uppercase mb-2">
          <span className="flex items-center gap-2 text-white">
            <Truck size={16} className="text-[#FFD900]" />
            {freeShippingReached ? (
              <span className="text-[#FFD900]">PARABÉNS! VOCÊ ATINGIU O FRETE GRÁTIS</span>
            ) : (
              <span>{remaining === 1 ? 'Falta 1 camisa' : `Faltam ${remaining} camisas`} para frete grátis</span>
            )}
          </span>
          <span className="text-[#FFD900]">{progressPercent}%</span>
        </div>
        <div className="w-full bg-[#0c0e10] h-2 overflow-hidden border border-[#333537]">
          <div 
            className="bg-[#FFD900] h-full transition-all duration-500 shadow-[0_0_10px_rgba(255, 217, 0,0.6)]" 
            style={{ width: `${progressPercent}%` }} 
          />
        </div>
      </div>

      )}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8">
        
        {/* Left: Cart Items List */}
        <div className="lg:col-span-7 space-y-4">
          {currentStep === 0 && cart.map((item) => (
            <div
              key={item.id}
              className="bg-[#1e2021] border border-[#333537] p-4 sm:p-5 flex gap-4 sm:gap-6 shadow-md"
            >
              {/* Thumbnail */}
              <div className="w-20 sm:w-24 aspect-[4/5] bg-[#0c0e10] border border-[#333537] overflow-hidden shrink-0">
                <CatalogPhoto
                  src={item.product.images?.[0] || undefined}
                  alt={productTitle(item.product)}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Info */}
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-headline-sm text-base sm:text-lg font-bold uppercase text-white">
                      {productTitle(item.product)}
                    </h3>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-[#c6c9ac] hover:text-[#ffb4ab] transition-colors p-1"
                      title="Remover item"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[#c6c9ac] uppercase pt-1">
                    <span className="bg-[#0c0e10] border border-[#333537] px-2 py-0.5 text-white">
                      Tam: <strong className="text-[#FFD900]">{item.size}</strong>
                    </span>
                    <span className="bg-[#0c0e10] border border-[#333537] px-2 py-0.5">
                      {item.product.version === 'jogador' ? 'Jogador' : 'Torcedor'}
                    </span>
                  </div>

                  <AvailabilityBadge product={item.product} quantity={stock[item.product.id] ?? 0} />
                  {/* Personalization if any */}
                  {(item.customName || item.customNumber) && (
                    <div className="mt-2 text-[11px] font-mono bg-[#121415] border border-[#333537] px-2.5 py-1 text-[#FFD900]">
                      Personalização: <strong>{item.customName || ''} #{item.customNumber || ''}</strong>
                    </div>
                  )}
                  {item.includePatch && (
                    <div className="mt-1 text-[11px] font-mono text-[#c6c9ac]">
                      + Patch Oficial de Manga
                    </div>
                  )}
                </div>

                {/* Quantity & Unit Price */}
                <div className="flex items-center justify-between pt-3 border-t border-[#333537]/50 mt-3">
                  <div className="flex items-center border border-[#333537] bg-[#0c0e10]">
                    <button
                      onClick={() => { setStockWarning(null); updateQuantity(item.id, item.quantity - 1); }}
                      className="w-8 h-8 flex items-center justify-center text-[#c6c9ac] hover:text-white"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-8 text-center text-xs font-mono font-bold text-white">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => {
                        const available = stock[item.product.id] ?? 0;
                        const inCart = cart.filter(line => line.product.id === item.product.id).reduce((total, line) => total + line.quantity, 0);
                        if (item.quantity >= 99) { setStockWarning({ productId: item.product.id, message: 'Cada item aceita até 99 unidades.' }); return; }
                        if (item.product.isReadyDelivery && inCart >= available) { setStockWarning({ productId: item.product.id, message: stockLimitMessage(available) }); return; }
                        setStockWarning(null);
                        updateQuantity(item.id, item.quantity + 1);
                      }}
                      className="w-8 h-8 flex items-center justify-center text-[#c6c9ac] hover:text-white"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <div className="text-right">
                    <span className="text-[#FFD900] font-headline-sm text-xl font-bold">
                      R$ {(item.unitPrice * item.quantity).toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>
                {stockWarning?.productId === item.product.id && <p role="status" className="mt-2 text-xs text-[#FFD900]">{stockWarning.message}</p>}

              </div>
            </div>
          ))}

          {currentStep === 1 && <div className="bg-[#1e2021] border border-[#333537] p-4 sm:p-6 space-y-4">
            <h3 className="font-headline-sm text-lg uppercase text-white font-bold flex items-center gap-2">
              <span className="w-2 h-4 bg-[#FFD900]" />
              Dados para entrega
            </h3>
            
            {addressStatus === 'loading' ? <p>Carregando endereço…</p> : addressStatus === 'error' ? <p role="alert">Não foi possível carregar seu endereço. Atualize a página e tente novamente.</p> : savedAddress && signedIn ? <div className="text-sm text-white">{profile && secondaryAddress && defaultAddress ? <label className="block font-bold">Endereço de entrega
                <select className="block w-full rounded bg-black p-2 text-white" value={useSecondary ? 'secondary' : 'default'} disabled={busy} onChange={e=>chooseAddress(profile, e.target.value === 'secondary')}>
                  <option value="default">Padrão · {defaultAddress.address}</option><option value="secondary">Secundário · {secondaryAddress.address}</option>
                </select></label> : <p className="font-bold">Endereço de entrega</p>}<p>{savedAddress.address}<br />{savedAddress.city} — CEP {savedAddress.cep}</p><Link onClick={rememberDelivery} href="/conta/?endereco=1" className="text-[#FFD900] underline">Alterar endereço</Link></div> : <p className="text-sm text-white">Para concluir a compra, entre na conta e cadastre seu endereço. <Link onClick={rememberDelivery} href="/conta/?endereco=1" className="text-[#FFD900] underline">Cadastrar endereço</Link></p>}
            {signedIn && savedAddress && <div className="grid gap-3 sm:grid-cols-2">
              <label>Nome do destinatário<input form="delivery-order" required minLength={2} maxLength={120} autoComplete="shipping name" placeholder="Nome completo" value={customerName} onChange={e=>setCustomerName(e.target.value)} className="block w-full bg-black border border-neutral-600 p-2" /></label>
              <label>Telefone com DDD<input form="delivery-order" required type="tel" autoComplete="tel-national" placeholder="(82) 99999-0000" value={phone} onChange={e=>setPhone(formatCustomerPhone(e.target.value))} className="block w-full bg-black border border-neutral-600 p-2" /></label>
              {awaitingCity && <p role="status" className="text-sm">{quotes.error
                ? <>Não foi possível confirmar o município pelo CEP. <button type="button" onClick={quotes.retry} className="underline">Tentar novamente</button></>
                : 'Confirmando o município da entrega…'}</p>}
              {savedAddress && freight.selected && !awaitingCity && !localDelivery && (useSavedCpf ? <div>
                <p>CPF do destinatário · final {cpf.slice(-2)}</p>
                <button type="button" className="text-sm underline" onClick={() => { setUseSavedCpf(false); setCpf(''); }}>Usar outro CPF neste pedido</button>
              </div> : <label>CPF do destinatário<input form="delivery-order" required inputMode="numeric" autoComplete="off" placeholder="000.000.000-00" value={cpf} onChange={e=>setCpf(formatCpf(e.target.value))} aria-describedby="cpf-entrega" className="block w-full bg-black border border-neutral-600 p-2" /><small id="cpf-entrega">Usado para o envio deste pedido. Não será adicionado ao seu cadastro.</small></label>)}
            </div>}
            {preorder && <PreorderDelivery />}
            {!hasPreorder && <fieldset className="space-y-3 border-t border-neutral-700 pt-4">
              <legend className="font-bold">{estimateByCep ? 'Calcular frete pelo CEP' : 'Forma de entrega'}</legend>
              {estimateByCep && <label className="block">CEP de destino
                <input inputMode="numeric" value={cep} placeholder="00000-000"
                  onChange={event => setTestCep(event.target.value.replace(/\D/g, '').slice(0, 8))}
                  className="mt-1 block w-full bg-black border border-neutral-600 p-2" />
              </label>}
              <div aria-live="polite">
                {freight.loading && <p>Consultando entrega…</p>}
                {freight.error && <p>{freight.error} <button type="button" onClick={freight.retry} className="underline">Tentar novamente</button></p>}
              </div>
              {freight.options.map(option => <label key={option.name} className="flex items-center gap-2">
                <input type="radio" name="shipping" checked={option.name === freight.selected?.name}
                  onChange={() => freight.select(option.name)} />
                {option.name} · {option.cents ? money(option.cents) : 'Grátis'}
                {option.days !== null && ` · ${option.days} ${option.days === 1 ? 'dia útil' : 'dias úteis'}`}
              </label>)}
            </fieldset>}
          </div>}

          {currentStep === 2 && <div className="bg-[#1e2021] border border-[#333537] p-4 sm:p-6 space-y-4">
            <div className="text-sm break-words">
              <div className="flex justify-between items-center gap-2">
                <strong>{preorder ? 'Sob encomenda' : freight.selected?.name}</strong>
                <button type="button" onClick={() => navigateStep(1)} className="text-[#FFD900] underline py-2">Editar entrega</button>
              </div>
              <p>{customerName} · {phone}</p>
              <p className="text-neutral-300">{savedAddress?.address} · {savedAddress?.city} · {savedAddress?.cep}</p>
            </div>
            <div className="border-t border-[#333537] pt-4">
              <h2 className="font-headline-sm text-lg uppercase font-bold mb-3">Forma de pagamento</h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={paymentMethod === 'Pix'}
                  onClick={() => setPaymentMethod('Pix')}
                  className={`p-3 text-xs font-mono font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                    paymentMethod === 'Pix'
                      ? 'bg-[#FFD900] text-[#121415] shadow-[0_0_12px_rgba(255, 217, 0,0.3)]'
                      : 'bg-[#0c0e10] text-[#c6c9ac] border border-[#333537] hover:border-[#FFD900]'
                  }`}
                >
                  <span>PIX (5% OFF)</span>
                </button>
                <button
                  type="button"
                  aria-pressed={paymentMethod === 'Cartao'}
                  onClick={() => setPaymentMethod('Cartao')}
                  className={`p-3 text-xs font-mono font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                    paymentMethod === 'Cartao'
                      ? 'bg-[#FFD900] text-[#121415] shadow-[0_0_12px_rgba(255, 217, 0,0.3)]'
                      : 'bg-[#0c0e10] text-[#c6c9ac] border border-[#333537] hover:border-[#FFD900]'
                  }`}
                >
                  <span>CARTÃO (ATÉ 3X SEM JUROS)</span>
                </button>
              </div>
            </div>

          </div>}
        </div>

        {/* Right: Order Summary */}
        <div className="contents lg:block lg:col-span-5">
          <div className="contents lg:block lg:bg-[#1e2021] lg:border lg:border-[#333537] lg:p-6 lg:sticky lg:top-28 lg:shadow-2xl">
            <div className="space-y-4 max-lg:bg-[#1e2021] max-lg:p-4 max-lg:border max-lg:border-[#333537]">
            <h3 className="font-headline-sm text-xl uppercase text-white font-bold pb-3 border-b border-[#333537]">
              Resumo do Pedido
            </h3>

            {/* Coupon field */}
            {currentStep !== 1 && <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="Código do cupom" aria-label="Código do cupom" maxLength={32} disabled={checkingCoupon || !!couponApplied}
                value={coupon}
                onChange={(e) => { setCoupon(e.target.value); setCouponError(''); }}
                className="min-w-0 flex-1 bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] px-3 py-2 text-xs font-mono uppercase text-white focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#282a2c] hover:bg-[#FFD900] text-white hover:text-[#121415] px-4 py-2 text-xs font-mono font-bold uppercase transition-colors"
              >
                {checkingCoupon ? 'Validando…' : couponApplied ? 'Remover' : 'Aplicar'}
              </button>
            </form>}
            {currentStep !== 1 && couponError && <p role="alert" className="text-sm text-red-300">{couponError}</p>}
            {couponApplied > 0 && (
              <div className="text-[11px] font-mono text-[#FFD900] flex items-center gap-1">
                <Check size={13} />
                Cupom {coupon} · {couponApplied}% {paymentMethod === 'Pix' ? 'após o desconto de 5% do Pix' : 'nos produtos'}
              </div>
            )}

            {/* Price breakdown */}
            <div className="space-y-2 text-xs font-mono text-[#c6c9ac]">
              <div className="flex justify-between">
                <span>Subtotal ({cart.reduce((acc, i) => acc + i.quantity, 0)} itens):</span>
                <span className="text-white">R$ {cartTotal.toFixed(2).replace('.', ',')}</span>
              </div>

              {amounts.pixDiscount > 0 && (
                <div className="flex justify-between text-[#FFD900]">
                  <span>Desconto Pix (5%):</span>
                  <span>- {money(amounts.pixDiscount)}</span>
                </div>
              )}
              {amounts.couponDiscount > 0 && (
                <div className="flex justify-between text-[#FFD900]">
                  <span>Cupom ({couponApplied}%):</span>
                  <span>- {money(amounts.couponDiscount)}</span>
                </div>
              )}

              {preorder && <div className="flex justify-between"><span>Taxa de importação</span><strong className="text-[#FFD900]">{importFee ? money(importFee) : 'Isenta'}</strong></div>}
              {!mixed && <div className="flex justify-between">
                <span>Frete:</span>
                <span className={freeShippingReached ? 'text-[#FFD900] font-bold' : 'text-white'}>
                  {freeShippingReached ? 'GRÁTIS' : freight.selected ? money(freight.selected.cents) : 'A calcular'}
                </span>
              </div>}

              {!mixed && <div className="border-t border-[#333537] pt-3 flex justify-between items-baseline">
                <span className="font-headline-sm text-base text-white font-bold uppercase">{freeShippingReached || freight.selected ? 'Total' : 'Total sem frete'}</span>
                <span className="text-[#FFD900] font-headline-sm text-3xl font-black">
                  R$ {finalTotal.toFixed(2).replace('.', ',')}
                </span>
              </div>}
            </div>

            </div>
            <form id="delivery-order" onSubmit={submitOrder} className="space-y-3 lg:mt-4 max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:self-end max-lg:bg-[#121415] max-lg:pt-2 max-lg:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              {currentStep === 2 && <p className="text-sm text-neutral-300">Ao confirmar, você será direcionado à InfinitePay para pagar.</p>}
              {exceedsStock && <p role="alert" className="text-red-300">Algumas quantidades da sacola superam o estoque disponível. Ajuste as quantidades para continuar.</p>}
              {error && <p role="alert" className="text-red-300">{error}</p>}
              {currentStep === 1 && addressStatus === 'ready' && (!signedIn || !savedAddress) ? (
                <Link onClick={rememberDelivery} href="/conta/?endereco=1" className="block text-center bg-[#FFD900] text-black py-3 font-bold">
                  {signedIn ? 'Cadastrar endereço' : 'Entrar ou criar conta'}
                </Link>
              ) : (
                <button type="submit" disabled={mixed || exceedsStock || checkingCoupon || busy ||
                  (currentStep > 0 && (awaitingCity || shippingPreview || !freight.selected || !signedIn || addressStatus !== 'ready' || !savedAddress))}
                  className="w-full bg-[#FFD900] text-black py-3 font-bold disabled:opacity-60">
                  {busy ? 'Registrando pedido…' : currentStep === 0 ? 'Continuar para entrega' :
                    currentStep === 1 ? (shippingPreview ? 'Simulação de frete' : 'Continuar para pagamento') :
                    paymentMethod === 'Pix' ? 'Pagar com Pix' : 'Pagar com cartão'}
                  {!mixed && !busy && <span className="lg:hidden text-sm"> · {money(Math.round(finalTotal * 100))}{!freeShippingReached && !freight.selected ? ' sem frete' : ''}</span>}
                </button>
              )}
            </form>

          </div>
        </div>

      </div>
    </div>
    </fieldset>
  );
}
