import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/campeonatos/', '/selecoes/', '/pronta-entrega/', '/lancamentos/', '/promocoes/', '/termos/', '/privacidade/']
    .map(path => ({ url: new URL(path, 'https://jopisport.shop').href }));
}
