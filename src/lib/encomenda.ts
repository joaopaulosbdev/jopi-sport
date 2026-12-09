import type { Product } from '@/types';

export function openEncomenda(number: string, model?: string, size?: string, photo?: string) {
  const destination = number.replace(/\D/g, '');
  if (!destination || destination === '5511999999999') {
    window.alert('O WhatsApp de encomendas ainda não foi configurado pela loja.');
    return;
  }
  const message = ['Olá, Jopi Sport! Quero encomendar uma camisa.',
    model && 'Modelo: ' + model, size && 'Tamanho: ' + size,
    photo ? 'Foto de referência: ' + new URL(photo, window.location.origin).href : 'Vou enviar a foto da camisa como referência.',
    'Podem confirmar o valor e o prazo?'].filter(Boolean).join('\n');
  window.open('https://wa.me/' + destination + '?text=' + encodeURIComponent(message),'_blank','noopener,noreferrer');
}

export function encomendarProduto(number: string, product: Product, size: string) {
  openEncomenda(number, product.name, size, product.images[0]);
}
