'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { catalogPhotoId, loadCatalogPhoto } from '@/lib/catalogPhotos';

export default function CatalogPhoto({ src, alt, loading, onError, ...props }: Omit<ComponentProps<'img'>, 'src' | 'alt'> & { src?: string; alt: string }) {
  const id = catalogPhotoId(src);
  const image = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState<{ id: string; url: string }>();

  useEffect(() => {
    if (!id) return;
    let active = true;
    const load = () => {
      loadCatalogPhoto(id).then((url) => {
        if (active) setLoaded({ id, url });
      }).catch(() => { /* The image stays empty if it cannot be loaded. */ });
    };
    const element = image.current;
    if (loading !== 'lazy' || !element || !('IntersectionObserver' in window)) {
      load();
      return () => { active = false; };
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '300px' });
    observer.observe(element);
    return () => { active = false; observer.disconnect(); };
  }, [id, loading]);

  const imageSource = id ? (loaded?.id === id ? loaded.url : undefined) : src;
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} ref={image} src={imageSource} alt={alt} loading={loading} onError={onError} />;
}
