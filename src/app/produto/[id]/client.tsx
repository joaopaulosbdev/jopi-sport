'use client';
import { productTitle, genderNames } from '@/lib/productTitle';
import { useShippingOptions } from '@/lib/shippingPreview';
import { money } from '@/lib/orders';
import { displaySizes, shirtSizes, chartNames, defaultChart } from '@/lib/shirtSizes';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { stockLimitMessage } from '@/lib/stockMessage';
import { AvailabilityBadge, VersionBadge } from '@/components/ProductBadges';
import CatalogPhoto from '@/components/CatalogPhoto';
import { PREORDER_TERM, PREORDER_TERMS } from '@/lib/orders';
import { encomendarProduto } from '@/lib/encomenda';

import React, { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/contexts/StoreContext';
import { 
  ShoppingBag, 
  ChevronRight, 
  Check, 
  ShieldCheck, 
  Ruler, 
  ArrowLeft, 
  Sparkles,
  Zap,
  CheckCircle2,
  Lock
} from 'lucide-react';


export default function ProductDetailPage({ id }: {id:string}) {
  const { products, addToCart, stock, cart, storeConfig, catalogStatus } = useStore();

  const product = products.find((p) => p.id === id);

  const [quoteCep, setQuoteCep] = useState('');
  const freight = useShippingOptions(product?.isReadyDelivery ? quoteCep : '', 1);
  const [chosenSize, setSelectedSize] = useState('');
  const [stockWarning, setStockWarning] = useState('');
  const selectedSize = product?.sizes.includes(chosenSize) ? chosenSize : product?.sizes[0] || '';
  const [customName, setCustomName] = useState('');
  const [customNumber, setCustomNumber] = useState('');
  const [includePatch, setIncludePatch] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [failedImage, setFailedImage] = useState('');

  if (catalogStatus === 'loading') return <p className="p-8" role="status">Carregando camisa…</p>;
  if (catalogStatus === 'error') return <p className="p-8" role="alert">Não foi possível carregar a camisa.</p>;

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 page-spacing text-center">
        <div className="bg-[#1e2021] border border-[#333537] p-5 sm:p-8 max-w-lg mx-auto shadow-2xl">
          <h1 className="text-2xl font-bold uppercase text-white font-headline-md mb-2">
            Manto não encontrado
          </h1>
          <p className="text-xs text-[#c6c9ac] mb-6">
            O manto que você procura pode ter esgotado ou sido movido.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#FFD900] text-[#121415] text-xs font-black uppercase tracking-wider hover:bg-white transition-all shadow"
          >
            <ArrowLeft size={16} /> Voltar para o Início
          </Link>
        </div>
      </div>
    );
  }

  const canCustomize = product.hasCustomizationOption !== false;
  const canAddPatch = canCustomize && product.hasPatchOption !== false;
  const customizationFee = canCustomize && (customName.trim() || customNumber.trim())
    ? product.customizationPrice ?? 20
    : 0;
  const patchFee = canAddPatch && includePatch ? product.patchPrice ?? 15 : 0;
  const totalPrice = product.price + customizationFee + patchFee;

  const handleAddToCart = () => {
    const available = stock[product.id] ?? 0;
    const inCart = cart.filter(item => item.product.id === product.id).reduce((sum, item) => sum + item.quantity, 0);
    if (!product.isReadyDelivery && cart.some(item => item.product.id === product.id && item.size === selectedSize && item.quantity >= 99)) { setAdded(false); setStockWarning('Cada item aceita até 99 unidades.'); return; }
    if (product.isReadyDelivery && inCart >= available) { setAdded(false); setStockWarning(stockLimitMessage(available)); return; }
    setStockWarning('');
    addToCart({
      product,
      size: selectedSize,
      quantity: 1,
      customName: canCustomize ? customName.trim() : '',
      customNumber: canCustomize ? customNumber.trim() : '',
      includePatch: canAddPatch && includePatch,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const handleWhatsAppBuy = () => encomendarProduto(storeConfig.whatsappNumber, product, selectedSize);

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const image = product.images[activeImageIndex] || product.images[0];

  const chartKey = product.gender === 'Feminino' ? 'feminino' : product.version === 'jogador' ? 'jogador' : 'torcedor';
  const chart = storeConfig.sizeCharts?.[chartKey] ?? defaultChart;
  return (
    <div className="page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#c6c9ac] uppercase mb-4 md:mb-6">
          <Link href="/" className="hover:text-[#FFD900] transition-colors">Início</Link>
          <span>/</span>
          <Link href="/campeonatos" className="hover:text-[#FFD900] transition-colors">Catálogo</Link>
          <span>/</span>
          <span className="text-[#FFD900] truncate max-w-xs sm:max-w-sm">{productTitle(product)}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
          
          {/* Left Column: Gallery */}
          <div className="lg:col-span-7 space-y-4">
            
            <div className="relative aspect-[4/5] bg-[#0c0e10] border border-[#333537] overflow-hidden shadow-2xl">
              {/* Badges */}
              <div className="absolute top-4 left-4 right-4 flex flex-wrap items-start gap-2 z-10">
                {discount > 0 && (
                  <span className="bg-[#FFD900] text-[#121415] text-xs font-black uppercase px-2.5 py-1 tracking-wider shadow">
                    -{discount}% OFF
                  </span>
                )}
                {product.isNew && (
                  <span className="bg-[#121415] text-[#FFD900] border border-[#FFD900] text-xs font-black uppercase px-2.5 py-1 tracking-wider">
                    LANÇAMENTO
                  </span>
                )}
                <VersionBadge version={product.version} />
                <AvailabilityBadge product={product} quantity={stock[product.id]} />
              </div>

              <CatalogPhoto
                src={image && image !== failedImage ? image : undefined}
                alt={productTitle(product)}
                onError={() => setFailedImage(image)}
                className="w-full h-full object-cover object-center"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e10] via-transparent to-transparent opacity-40 pointer-events-none" />
            </div>

            {/* Thumbnail selector if multiple images */}
            {product.images && product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`w-20 aspect-square bg-[#0c0e10] border transition-all overflow-hidden shrink-0 ${
                      activeImageIndex === idx ? 'border-[#FFD900] shadow-[0_0_10px_rgba(255, 217, 0,0.4)]' : 'border-[#333537] opacity-60 hover:opacity-100'
                    }`}
                  >
                    <CatalogPhoto src={img} alt={`Foto ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Technical Garment Specs */}
            <div className="bg-[#1e2021] border border-[#333537] p-4 sm:p-6 space-y-4">
              <h3 className="font-headline-sm text-lg uppercase text-white font-bold flex items-center gap-2">
                <span className="w-2 h-4 bg-[#FFD900]" />
                Especificações do Manto
              </h3>
              <p className="text-xs sm:text-sm text-[#c6c9ac] leading-relaxed">
                {product.description || 'Manto confeccionado com tecido de alta tecnologia dry-fit para máxima ventilação, leveza e durabilidade. Escudo e detalhes com acabamento de precisão.'}
              </p>
              
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#333537]/50 text-xs font-mono">
                <div>
                  <span className="text-[#c6c9ac] block text-[10px] uppercase">Gênero:</span>
                  <span className="text-white font-bold">{product.gender ? genderNames[product.gender] : 'Unissex Adulto'}</span>
                </div>
                <div>
                  <span className="text-[#c6c9ac] block text-[10px] uppercase">Origem:</span>
                  <span className="text-white font-bold">Importado</span>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Purchasing & Personalization */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Header info */}
            <div className="space-y-2 border-b border-[#333537] pb-6">
              <h1 className="text-2xl sm:text-3xl font-black uppercase text-white font-headline-md leading-tight">
                {productTitle(product)}
              </h1>

              {/* Price block */}
              <div className="pt-2">
                {product.originalPrice != null && product.originalPrice > product.price && (
                  <div className="text-xs text-[#c6c9ac] line-through font-mono">
                    De R$ {product.originalPrice.toFixed(2).replace('.', ',')}
                  </div>
                )}
                <div className="flex items-baseline gap-3">
                  <span className="text-[#FFD900] font-headline-sm text-4xl font-black">
                    R$ {totalPrice.toFixed(2).replace('.', ',')}
                  </span>
                  <span className="text-xs font-mono text-white bg-[#1e2021] border border-[#333537] px-2 py-0.5 uppercase">
                    5% OFF NO PIX: R$ {(totalPrice * 0.95).toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <div className="text-xs text-[#c6c9ac] font-mono pt-1">
                  ou parcele em até <strong className="text-white">3x sem juros de R$ {(totalPrice / 3).toFixed(2).replace('.', ',')}</strong>
                </div>
              </div>
            </div>

            {/* Sizing Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-white uppercase font-bold">Selecione o Tamanho:</span>
                <button
                  type="button"
                  onClick={() => setShowSizeModal(true)}
                  className="text-[#FFD900] hover:underline flex items-center gap-1 uppercase font-bold"
                >
                  <Ruler size={13} /> Tabela de Medidas
                </button>
              </div>

              <div className="grid grid-flow-col auto-cols-fr gap-1 sm:gap-1.5">
                {displaySizes(product.sizes).map((size) => (
                  <button
                    key={size}
                    type="button" disabled={!product.sizes.includes(size) || (product.isReadyDelivery && (!product.inStock || !(stock[product.id] > 0)))}
                    onClick={() => setSelectedSize(size)}
                    className={`disabled:line-through disabled:opacity-45 disabled:cursor-not-allowed min-w-0 h-10 px-0 text-xs font-mono font-bold transition-all flex items-center justify-center ${
                      selectedSize === size
                        ? 'bg-[#FFD900] text-[#121415] shadow-[0_0_12px_rgba(255, 217, 0,0.35)]'
                        : 'bg-[#1e2021] text-white border border-[#333537] hover:border-[#FFD900]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {canCustomize && (
            <div className="bg-[#1e2021] border border-[#333537] p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-[#FFD900]" />
                  <span className="text-xs font-mono font-black uppercase text-white tracking-wider">
                    Personalização Profissional (+R$ {(product.customizationPrice ?? 20).toFixed(2).replace('.', ',')})
                  </span>
                </div>
                {(customName.trim() || customNumber.trim()) && (
                  <button
                    onClick={() => {
                      setCustomName('');
                      setCustomNumber('');
                    }}
                    className="text-[10px] font-mono text-[#ffb4ab] hover:underline uppercase"
                  >
                    Limpar
                  </button>
                )}
              </div>

              {/* Real-time Kit Back Preview */}
              <div className="bg-[#0c0e10] border border-[#333537] p-4 text-center space-y-1">
                <div className="text-[10px] font-mono uppercase text-[#c6c9ac]">PRÉVIA DAS COSTAS:</div>
                <div className="font-headline-sm text-xl uppercase tracking-widest text-[#FFD900]">
                  {customName.trim() ? customName.toUpperCase() : 'SEU NOME'}
                </div>
                <div className="font-headline-sm text-5xl font-black text-white">
                  {customNumber.trim() ? customNumber : '10'}
                </div>
              </div>

              {/* Input fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1">
                    Nome na Camisa
                  </label>
                  <input
                    type="text"
                    maxLength={14}
                    placeholder="Ex: SILVA"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value.toUpperCase())}
                    className="w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] px-3 py-2 text-xs font-mono uppercase text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#c6c9ac] mb-1">
                    Número (Até 2 dígitos)
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    placeholder="Ex: 9"
                    value={customNumber}
                    onChange={(e) => setCustomNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-[#0c0e10] border border-[#333537] focus:border-[#FFD900] px-3 py-2 text-xs font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

            </div>
            )}

            {canAddPatch && (
              <label className="flex items-center gap-3 p-4 cursor-pointer border border-[#333537] bg-[#1e2021]">
                <input
                  type="checkbox"
                  checked={includePatch}
                  onChange={(e) => setIncludePatch(e.target.checked)}
                  className="w-4 h-4 accent-[#FFD900]"
                />
                <span className="text-xs font-mono text-[#e2e2e4]">
                  Incluir Patch Oficial de Manga (+R$ {(product.patchPrice ?? 15).toFixed(2).replace('.', ',')})
                </span>
              </label>
            )}

            {!product.isReadyDelivery ? <section className="space-y-2 border border-[#333537] bg-[#1e2021] p-4 text-sm">
              <h2 className="font-bold text-[#FFD900]">Entrega sob encomenda</h2>
              <p>{PREORDER_TERMS}</p><p>{PREORDER_TERM}</p>
            </section> : <section className="space-y-2 border border-[#333537] bg-[#1e2021] p-4">
              <label className="block text-sm font-bold">Calcular frete para uma camisa
                <input inputMode="numeric" autoComplete="postal-code" placeholder="Digite seu CEP" value={quoteCep}
                  onChange={event => setQuoteCep(event.target.value.replace(/\D/g, '').slice(0, 8))}
                  className="mt-2 block w-full rounded border border-neutral-600 bg-[#121415] p-2" />
              </label>
              <div aria-live="polite" className="space-y-1 text-sm">
                {freight.loading && <p>Consultando entrega…</p>}
                {freight.error && <p>{freight.error} <button type="button" onClick={freight.retry} className="underline">Tentar novamente</button></p>}
                {freight.options.map(option => <p key={option.name}>{option.name} · {option.cents ? money(option.cents) : 'Grátis'}
                  {option.days !== null && ` · ${option.days} ${option.days === 1 ? 'dia útil' : 'dias úteis'}`}</p>)}
              </div>
            </section>}
            {/* Action Buttons */}
            <div className="space-y-3 pt-2">
              {product.inStock && (!product.isReadyDelivery || stock[product.id] > 0) ? <button
                onClick={handleAddToCart}
                className={`enabled:cursor-pointer w-full py-4 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(255, 217, 0,0.3)] ${
                  added
                    ? 'bg-emerald-500 text-white'
                    : 'bg-[#FFD900] hover:bg-white text-[#121415] hover:text-black'
                }`}
              >
                {added ? (
                  <>
                    <Check size={18} className="stroke-[3]" />
                    <span>Adicionado à Sacola!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} className="stroke-[2.5]" />
                    <span>Adicionar à Sacola</span>
                  </>
                )}
              </button> : <button disabled className="w-full bg-neutral-800 text-neutral-300 py-3 text-xs font-bold uppercase">Fora de estoque</button>}
        {!product.isReadyDelivery && <button
                onClick={handleWhatsAppBuy}
                className="cursor-pointer w-full py-3.5 bg-[#1e2021] hover:bg-[#282a2c] text-white hover:text-[#FFD900] border border-[#333537] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
              >
                <WhatsAppIcon size={18} className="text-[#FFD900]" />
                <span>Encomendar pelo WhatsApp</span>
        </button>}
              {stockWarning && <p role="status" className="text-sm text-[#FFD900]">{stockWarning}</p>}
            </div>

            {/* Guarantees */}
            <div className="bg-[#121415] border border-[#333537] p-4 grid grid-cols-2 gap-3 text-xs font-mono text-[#c6c9ac]">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-[#FFD900] shrink-0" />
                <span>Garantia Total</span>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Sizing Modal */}
      {showSizeModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1e2021] border border-[#333537] max-w-lg w-full max-h-[90dvh] overflow-y-auto p-3 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#333537]">
              <h3 className="font-headline-sm text-lg font-bold uppercase text-white">
                Tabela de medidas · {chartNames[chartKey]}
              </h3>
              <button
                onClick={() => setShowSizeModal(false)}
                className="text-[#c6c9ac] hover:text-white text-lg font-mono font-bold"
              >
                ✕
              </button>
            </div>

            <table className="w-full text-center font-mono text-[10px] sm:text-xs text-[#c6c9ac] tabular-nums [&_th]:border [&_td]:border [&_th]:border-[#333537] [&_td]:border-[#333537] [&_th]:py-2 [&_td]:py-2">
              <thead className="bg-[#0c0e10] text-[#FFD900] uppercase">
                <tr>
                  <th scope="col">Tam.</th>
                  <th scope="col">Largura<br />(cm)</th>
                  <th scope="col">Comprimento<br />(cm)</th>
                  <th scope="col">Peso<br />(kg)</th>
                </tr>
              </thead>
              <tbody>
                {shirtSizes.map(size => {
                  const { width, length, weight } = chart[size] ?? defaultChart[size];
                  return (
                    <tr key={size} className={size === selectedSize ? 'bg-[#FFD900]/10 text-[#FFD900]' : ''}>
                      <th scope="row">{size}</th>
                      <td>{width}</td>
                      <td>{length}</td>
                      <td>{weight}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <p className="text-xs text-[#c6c9ac]">
              Medidas e pesos estimados. As medidas podem variar em até 2 cm. Compare com uma camisa sobre uma superfície plana. Meça a largura de axila a axila e o comprimento do ombro à barra.
            </p>

            <button
              onClick={() => setShowSizeModal(false)}
              className="w-full py-2.5 bg-[#FFD900] text-[#121415] font-black uppercase text-xs"
            >
              Fechar Tabela
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
