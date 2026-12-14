import { productTitle } from './productTitle';
import type { Product } from '@/types';
import { catalogPhotoId } from '@/lib/catalogPhotos';
import { productUrl } from '@/utils/productUrl';

function whatsappUrl(number: string, message: string) {
  const destination = number.replace(/\D/g, '');
  return destination && destination !== '5511999999999' ? 'https://wa.me/' + destination + '?text=' + encodeURIComponent(message) : undefined;
}

export function pedidoPersonalizadoUrl(number: string) {
  return whatsappUrl(number, 'Olá, Jopi Sport! Estou procurando uma camisa que não encontrei no catálogo. Posso enviar uma foto para consultar o valor e o prazo?');
}

export function openEncomenda(number: string, model?: string, size?: string, photo?: string) {
  const message = ['Olá, Jopi Sport! Quero encomendar uma camisa.',
    model && 'Modelo: ' + model, size && 'Tamanho: ' + size,
    photo ? 'Foto de referência: ' + new URL(photo, window.location.origin).href : 'Vou enviar a foto da camisa como referência.',
    'Podem confirmar o valor e o prazo?'].filter(Boolean).join('\n');
  const url = whatsappUrl(number, message);
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
  else window.alert('O WhatsApp de encomendas ainda não foi configurado pela loja.');
}

export function encomendarProduto(number: string, product: Product, size: string) {
  const photo = product.images[0];
  openEncomenda(number, productTitle(product), size, catalogPhotoId(photo) ? productUrl(product.id) : photo);
}
