'use client';
import { productTitle } from '@/lib/productTitle';
import { displaySizes } from '@/lib/shirtSizes';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { AvailabilityBadge, VersionBadge } from '@/components/ProductBadges';
import CatalogPhoto from '@/components/CatalogPhoto';
import { encomendarProduto } from '@/lib/encomenda';
import { stockLimitMessage } from '@/lib/stockMessage';

import React, { useState } from 'react';
import { productUrl } from '@/utils/productUrl';
import Link from 'next/link';
import { Product } from '@/types';
import { useStore } from '@/contexts/StoreContext';
import { ShoppingBag, Check, Zap } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart, stock, cart, storeConfig } = useStore();
  const [chosenSize, setSelectedSize] = useState('');
  const selectedSize = product.sizes.includes(chosenSize) ? chosenSize : product.sizes[0] || '';
  const [added, setAdded] = useState(false);
  const [stockWarning, setStockWarning] = useState('');
  const [failedImage, setFailedImage] = useState('');

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleQuickAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const available = stock[product.id] ?? 0;
    const inCart = cart.filter(item => item.product.id === product.id).reduce((sum, item) => sum + item.quantity, 0);
    if (!product.isReadyDelivery && cart.some(item => item.product.id === product.id && item.size === selectedSize && item.quantity >= 99)) { setAdded(false); setStockWarning('Cada item aceita até 99 unidades.'); return; }
    if (product.isReadyDelivery && inCart >= available) { setAdded(false); setStockWarning(stockLimitMessage(available)); return; }
    setStockWarning('');
    addToCart({
      product,
      size: selectedSize,
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleWhatsAppBuy = () => encomendarProduto(storeConfig.whatsappNumber, product, selectedSize);

  const image = product.images[0];

  return (
    <div className="group relative bg-[#1e2021] border border-[#333537] hover:border-[#FFD900] transition-all flex flex-col justify-between overflow-hidden shadow-lg hover:shadow-[0_0_20px_rgba(255, 217, 0,0.15)]">
      
      {/* Top Image Area (4:5 Athletic Crop) */}
      <div className="flex flex-1 flex-col">
        <Link href={productUrl(product.id)} className="relative block aspect-[4/5] bg-[#0c0e10] overflow-hidden border-b border-[#333537]/60">
          
          {/* Micro-Chips & Badges */}
          <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-start gap-1.5 z-10">
            {discount > 0 && (
              <span className="bg-[#FFD900] text-[#121415] text-[10px] font-black uppercase px-2 py-0.5 tracking-wider shadow">
                -{discount}% OFF
              </span>
            )}
            {product.isNew && (
              <span className="bg-[#121415] text-[#FFD900] border border-[#FFD900] text-[10px] font-black uppercase px-2 py-0.5 tracking-wider">
                LANÇAMENTO
              </span>
            )}
            <AvailabilityBadge product={product} quantity={stock[product.id]} />
          </div>

          {/* Product Image */}
          <CatalogPhoto
            src={image && image !== failedImage ? image : undefined}
            loading="lazy"
            alt={productTitle(product)}
            onError={() => setFailedImage(image)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
          />

          {/* Bottom Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1e2021] via-transparent to-transparent opacity-60" />
        </Link>

        {/* Content Area */}
        <div className="flex flex-1 flex-col gap-3 p-4">
          
          <div className="flex min-h-6 items-center"><VersionBadge version={product.version} /></div>
          <Link href={productUrl(product.id)} className="block group-hover:text-[#FFD900] transition-colors">
            <h3 className="text-white font-headline-sm text-lg font-bold uppercase leading-snug line-clamp-2 min-h-[2lh]">
              {productTitle(product)}
            </h3>
          </Link>

          {/* Pricing */}
          <div className="mt-auto pt-1">
            <div className="min-h-4 text-xs text-[#c6c9ac] line-through font-mono">
              {discount > 0 && product.originalPrice ? `R$ ${product.originalPrice.toFixed(2).replace('.', ',')}` : null}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[#FFD900] font-headline-sm text-2xl font-bold tracking-tight">
                R$ {product.price.toFixed(2).replace('.', ',')}
              </span>
              <span className="text-[10px] font-mono text-[#c6c9ac] uppercase">
                no PIX (-5%)
              </span>
            </div>
            <div className="text-[11px] text-[#c6c9ac] pt-0.5">
              ou até <span className="text-white font-bold">3x sem juros de R$ {(product.price / 3).toFixed(2).replace('.', ',')}</span>
            </div>
          </div>

          {/* Size Selector Boxy Chips */}
          <div className="pt-2">
            <div className="flex items-center justify-between text-[10px] text-[#c6c9ac] font-mono uppercase mb-1.5">
              <span>Tamanho:</span>
              <span className="text-[#FFD900] font-bold">{selectedSize}</span>
            </div>
            <div className="grid grid-flow-col auto-cols-fr gap-1">
              {displaySizes(product.sizes).map((size) => (
                <button
                  key={size}
                  type="button" disabled={!product.sizes.includes(size) || (product.isReadyDelivery && (!product.inStock || !(stock[product.id] > 0)))}
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedSize(size);
                  }}
                  className={`disabled:line-through disabled:opacity-45 disabled:cursor-not-allowed min-w-0 h-7 px-0 text-[11px] font-mono font-bold transition-all ${
                    selectedSize === size
                      ? 'bg-[#FFD900] text-[#121415] shadow-[0_0_8px_rgba(255, 217, 0,0.4)]'
                      : 'bg-[#121415] text-[#e2e2e4] border border-[#333537] hover:border-[#FFD900]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 pt-0 grid gap-2 [&>button]:h-11 [&>button]:py-0">
        {product.inStock && (!product.isReadyDelivery || stock[product.id] > 0) ? <button
          onClick={handleQuickAddToCart}
          className={`enabled:cursor-pointer flex items-center justify-center gap-1.5 py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
            added
              ? 'bg-emerald-500 text-white'
              : 'bg-[#FFD900] hover:bg-white text-[#121415] hover:text-black shadow-[0_0_12px_rgba(255, 217, 0,0.2)]'
          }`}
        >
          {added ? (
            <>
              <Check size={14} className="stroke-[3]" />
              <span>Adicionado!</span>
            </>
          ) : (
            <>
              <ShoppingBag size={14} className="stroke-[2.5]" />
              <span>Sacola</span>
            </>
          )}
        </button> : <button disabled className="w-full bg-neutral-800 text-neutral-300 py-3 text-xs font-bold uppercase">Fora de estoque</button>}
        {!product.isReadyDelivery && <button
          onClick={handleWhatsAppBuy}
          className="cursor-pointer flex items-center justify-center gap-1.5 py-2.5 bg-[#121415] hover:bg-[#282a2c] text-white hover:text-[#FFD900] border border-[#333537] text-xs font-bold uppercase tracking-wider transition-colors"
        >
          <WhatsAppIcon size={14} className="text-[#FFD900]" />
          <span>Encomendar pelo WhatsApp</span>
        </button>}
        {stockWarning && <p role="status" className="text-xs leading-relaxed text-[#FFD900]">{stockWarning}</p>}
      </div>

    </div>
  );
}
