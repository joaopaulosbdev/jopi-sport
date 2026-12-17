'use client';

import Link from 'next/link';
import {usePathname, useSearchParams} from 'next/navigation';
import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {useStore} from '@/contexts/StoreContext';
import {consentKey, forgetMetrics, item, measure, measureCart, preference, startMetrics} from '@/lib/metrics';

function subscribe(refresh:()=>void) {
  window.addEventListener('storage', refresh);
  window.addEventListener('jopi-preference', refresh);
  return ()=>{
    window.removeEventListener('storage', refresh);
    window.removeEventListener('jopi-preference', refresh);
  };
}

export default function StoreMetrics() {
  const path = usePathname();
  const params = useSearchParams();
  const {cart,products,accessStatus} = useStore();
  const choice = useSyncExternalStore(subscribe,preference,()=> 'loading');
  const [editing,setEditing] = useState(false);
  const [dismissed,setDismissed] = useState(false);
  const eligible = !path.startsWith('/admin') && (accessStatus === 'signedOut' || accessStatus === 'denied');
  const enabled = eligible && choice === 'yes';
  const id = path.startsWith('/produto/') ? params.get('id') || path.split('/')[2] : null;
  const product = id ? products.find(p=>p.id===id) : undefined;
  const lastProduct = useRef('');
  const viewedCart = useRef(false);

  useEffect(()=>{
    const show = ()=>{setEditing(true);setDismissed(false);};
    window.addEventListener('jopi-cookies',show);
    return ()=>window.removeEventListener('jopi-cookies',show);
  },[]);
  useEffect(()=>{
    if (!enabled) return;
    const stop = startMetrics();
    function linkClick(e:MouseEvent) {
      const link = e.target instanceof Element && e.target.closest('a');
      if (link && link.hostname === 'wa.me') measure('whatsapp_click');
    }
    document.addEventListener('click',linkClick,true);
    return ()=>{document.removeEventListener('click',linkClick,true);stop?.();};
  },[enabled]);
  useEffect(()=>{if(enabled) measure('page_view');},[path,params,enabled]);
  useEffect(()=>{
    if (!enabled || !product) { lastProduct.current='';return; }
    if (lastProduct.current !== product.id) {
      measure('view_item',{currency:'BRL',value:product.price,items:[item(product)]});
      lastProduct.current=product.id;
    }
  },[product,enabled]);
  useEffect(()=>{
    if (!enabled || !path.startsWith('/carrinho')) {viewedCart.current=false;return;}
    if (cart.length && !viewedCart.current) {
      measureCart('view_cart',cart);
      viewedCart.current=true;
    }
  },[cart,enabled,path]);

  function choose(allow:boolean) {
    if(!allow) forgetMetrics();
    try {localStorage.setItem(consentKey,allow?'yes':'no');} catch { /* Remain off without storage. */ }
    window.dispatchEvent(new Event('jopi-preference'));
    setEditing(false);
    setDismissed(true);
  }
  if (path.startsWith('/admin') || (!editing && (!eligible || choice || dismissed))) return null;
  return (
    <aside aria-label="Preferências de cookies" className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-h-[80dvh] max-w-2xl overflow-auto rounded-lg border border-neutral-600 bg-[#1e2021] p-4 text-sm text-white shadow-2xl sm:p-5">
      <h2 className="font-bold">Cookies de análise</h2>
      <p className="my-2 text-neutral-200">Com sua permissão, usamos o Google Analytics para entender visitas e compras. Você pode recusar e continuar comprando. Mude sua escolha no rodapé. <Link href="/privacidade/" className="underline">Política de privacidade</Link></p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="min-h-11 cursor-pointer rounded border border-[#FFD900] font-bold text-[#FFD900]" onClick={()=>choose(false)}>Recusar</button>
        <button type="button" className="min-h-11 cursor-pointer rounded bg-[#FFD900] font-bold text-black" onClick={()=>choose(true)}>Aceitar</button>
      </div>
    </aside>
  );
}
