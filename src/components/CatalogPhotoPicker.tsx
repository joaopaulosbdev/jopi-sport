'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { MAX_CATALOG_PHOTO_BYTES, uploadCatalogPhoto } from '@/lib/catalogPhotos';

async function preparePhoto(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('Escolha uma imagem de até 20 MB.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Não consegui abrir essa foto. Use JPG, PNG, WebP ou AVIF.');
  });

  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Não consegui preparar a foto neste navegador.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }

  for (const quality of [0.8, 0.65, 0.5, 0.35]) {
    const webp = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (webp?.type !== 'image/webp') break;
    if (webp.size <= MAX_CATALOG_PHOTO_BYTES) return webp;
  }
  throw new Error('Não consegui gerar um WebP de até 256 KB. Tente uma foto menor.');
}

function downloadPhoto(webp: Blob, name: string) {
  const slug = name.replace(/\.[^.]+$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'foto';
  const url = URL.createObjectURL(webp);
  const download = document.createElement('a');
  download.href = url;
  download.download = `${slug}.webp`;
  download.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CatalogPhotoPicker({ onSelect, setUploading }: {
  onSelect: (url: string) => void;
  setUploading: (uploading: boolean) => void;
}) {
  const [action, setAction] = useState<'upload' | 'download' | null>(null);
  const [message, setMessage] = useState('');
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; setUploading(false); };
  }, [setUploading]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>, mode: 'upload' | 'download') {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setAction(mode);
    setMessage('');
    if (mode === 'upload') setUploading(true);
    try {
      if (mode === 'download') {
        const photo = await preparePhoto(file);
        if (!active.current) return;
        downloadPhoto(photo, file.name);
        setMessage(`WebP baixado (${Math.ceil(photo.size / 1024)} KB).`);
        return;
      }
      if (!['image/webp', 'image/avif'].includes(file.type)) throw new Error('Escolha um arquivo WebP ou AVIF.');
      if (file.size > MAX_CATALOG_PHOTO_BYTES) throw new Error('A foto deve ter até 256 KB. Use o conversor para reduzir o tamanho.');
      const header = new TextDecoder('ascii').decode(await file.slice(0, 12).arrayBuffer());
      const valid = file.type === 'image/webp'
        ? header.startsWith('RIFF') && header.endsWith('WEBP')
        : header.slice(4) === 'ftypavif' || header.slice(4) === 'ftypavis';
      if (!valid) throw new Error('O arquivo não corresponde a uma foto WebP ou AVIF válida.');
      const bitmap = await createImageBitmap(file).catch(() => { throw new Error('Não consegui abrir essa foto.'); });
      bitmap.close();
      const url = await uploadCatalogPhoto(file).catch(() => { throw new Error('Não consegui enviar a foto. Confira sua conexão e tente novamente.'); });
      if (!active.current) return;
      onSelect(url);
      setMessage('Foto enviada. Salve o produto para exibi-la na loja.');
    } catch (error) {
      if (active.current) setMessage(error instanceof Error ? error.message : 'Não consegui processar a foto.');
    } finally {
      if (active.current) {
        setAction(null);
        if (mode === 'upload') setUploading(false);
      }
    }
  }

  return (
    <div className="space-y-2 text-xs text-neutral-700">
      <div className="flex flex-wrap gap-2">
        <label className="cursor-pointer rounded-lg bg-black px-3 py-2 font-bold text-[#FFD900] focus-within:ring-2 focus-within:ring-black">
          {action === 'upload' ? 'Enviando foto…' : 'Enviar foto em WebP ou AVIF'}
          <input type="file" accept="image/webp,image/avif,.webp,.avif" disabled={!!action} className="sr-only" onChange={(event) => void handleFile(event, 'upload')} />
        </label>
        <label className="cursor-pointer rounded-lg border border-neutral-300 px-3 py-2 font-bold focus-within:ring-2 focus-within:ring-black">
          {action === 'download' ? 'Preparando…' : 'Converter e baixar em WebP'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={!!action} className="sr-only" onChange={(event) => void handleFile(event, 'download')} />
        </label>
      </div>
      <p>Até 256 KB por foto. Use o conversor se precisar reduzir o arquivo.</p>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
