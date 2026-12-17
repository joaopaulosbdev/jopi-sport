import type { CartItem, Product } from '@/types';
import type { OrderLine } from './orders';

export const consentKey = 'jopi:analytics:v1';
const pendingKey = 'jopi:metrics:pending';
const measurement = 'G-YGHHWTF9BL';
type Item = { item_id: string; item_name: string; price: number; quantity: number };
type EventName = 'page_view' | 'view_item' | 'add_to_cart' | 'view_cart' | 'begin_checkout' | 'add_payment_info' | 'purchase' | 'whatsapp_click';
type Fields = {items?: Item[]; currency?: 'BRL'; value?: number; transaction_id?: string; shipping?: number; tax?: number; payment_type?: string};
type Tag = (...params: unknown[]) => void;
let tag: Tag | undefined;

export function preference() {
  try { return localStorage.getItem(consentKey); } catch { return null; }
}

function pageInfo() {
  const section = location.pathname.split('/')[1];
  const path = ['campeonatos','selecoes','produto','carrinho','conta','lancamentos','promocoes','pronta-entrega','termos','privacidade'].includes(section) ? '/' + section + '/' : '/';
  return {page_location: location.origin + path, page_title: section && path !== '/' ? section : 'Jopi Sport Shop'};
}

export function startMetrics() {
  if (preference() !== 'yes' || location.pathname.startsWith('/admin') || location.hostname !== 'jopisport.shop') return;
  // Keep automatic link, form and history listeners away from checkout and account data.
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Métricas da loja';
  frame.referrerPolicy = 'no-referrer';
  const queue: unknown[][] = [];
  tag = (...args) => { queue.push(args); };
  frame.src = '/metrics/';
  frame.onload = () => {
    const win = frame.contentWindow as (Window & {gtag: Tag; JSON: JSON}) | null;
    if (!win || !frame.isConnected || preference() !== 'yes' || location.pathname.startsWith('/admin')) return;
    const bootstrap = win.document.createElement('script');
    bootstrap.textContent = 'window.dataLayer=[];window.gtag=function(){window.dataLayer.push(arguments)};gtag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});gtag("set","send_page_view",false);gtag("js",new Date())';
    win.document.head.append(bootstrap);
    if (!win.gtag) return;
    tag = (...args) => win.gtag(...win.JSON.parse(JSON.stringify(args)));
    for (const args of queue.splice(0)) tag(...args);
    const script = win.document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
    win.document.head.append(script);
  };
  let referrer = '';
  try { referrer = new URL(document.referrer).origin + '/'; } catch { /* direct visit */ }
  tag('config',measurement,{...pageInfo(), page_referrer:referrer, send_page_view:false,
    cookie_domain:'jopisport.shop', allow_google_signals:false, allow_ad_personalization_signals:false});
  document.body.append(frame);
  return () => { tag = undefined; frame.remove(); };
}

export function forgetMetrics() {
  tag = undefined;
  try {
    localStorage.removeItem(pendingKey);
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (/^_ga(_[A-Z0-9]+)?$/i.test(name)) {
        document.cookie = name + '=; Max-Age=0; Path=/; Domain=jopisport.shop';
        document.cookie = name + '=; Max-Age=0; Path=/';
      }
    }
  } catch { /* Browser storage disabled */ }
}

export function measure(event: EventName, fields: Fields = {}) {
  if (!tag || preference() !== 'yes' || location.pathname.startsWith('/admin')) return false;
  try {
    tag('event',event,{...pageInfo(),...fields,send_to:measurement});
    return true;
  } catch { return false; }
}

export function item(product: Product, quantity = 1, price = product.price): Item {
  return {item_id:product.id, item_name:product.name, price, quantity};
}

export function measureCart(event:'view_cart'|'begin_checkout'|'add_payment_info',cart:CartItem[],payment?:string) {
  const items = cart.map(line=>item(line.product,line.quantity,line.unitPrice));
  measure(event,{currency:'BRL',items,value:items.reduce((v,i)=>v+Math.round(i.price*100)*i.quantity,0)/100,payment_type:payment});
}

function pending(): Record<string,number> {
  return JSON.parse(localStorage.getItem(pendingKey) || '{}');
}

export function rememberCheckout(id:string) {
  if (!tag || preference() !== 'yes') return;
  try {
    const recent = Object.entries(pending()).filter(([,time])=>Date.now()-time < 7*86400000);
    localStorage.setItem(pendingKey, JSON.stringify({...Object.fromEntries(recent),[id]:Date.now()}));
  } catch { /* Analytics must never interrupt payment. */ }
}

export function confirmedPurchase(id:string, lines:OrderLine[], total:number, shipping:number, tax:number) {
  try {
    const orders = pending();
    if (!orders[id] || Date.now()-orders[id] > 7*86400000 || !lines.length) return;
    const items = lines.map(line=>({item_id:line.productId,item_name:line.name,quantity:line.quantity,price:line.unitCents/100}));
    if (measure('purchase',{transaction_id:id,currency:'BRL',items,value:total/100,shipping:shipping/100,tax:tax/100})) {
      delete orders[id];
      localStorage.setItem(pendingKey,JSON.stringify(orders));
    }
  } catch { /* Storage may be disabled. */ }
}
