'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { MAX_CATALOG_PHOTO_BYTES, uploadCatalogPhoto } from '@/lib/catalogPhotos';

async function preparePhoto(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('Escolha uma imagem de até 20 MB.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Não consegui abrir essa foto. Confira o arquivo e tente novamente.');
  });

  const canvas = document.createElement('canvas');
  try {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Não consegui preparar a foto neste navegador.');
    const longest = Math.max(bitmap.width, bitmap.height);
    for (const edge of [1400, 1120, 896, 720, 576, 448]) {
      const scale = Math.min(1, edge / longest);
      if (edge !== 1400 && scale === 1) continue;
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.78, 0.68, 0.58]) {
        const webp = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
        if (webp?.type !== 'image/webp') throw new Error('Este navegador não consegue gerar WebP. Tente outro navegador.');
        if (webp.size && webp.size <= MAX_CATALOG_PHOTO_BYTES) return webp;
      }
    }
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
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

export default function CatalogPhotoPicker({ onSelect, setUploading, category = false }: {
  category?: boolean;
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
      if (category) {
        const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
        const jpeg = file.type === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
        const png = file.type === 'image/png' && [137,80,78,71,13,10,26,10].every((byte, i) => bytes[i] === byte);
        if (!jpeg && !png) throw new Error('Escolha uma imagem JPEG ou PNG.');
      }
      if (mode === 'download') {
        const photo = await preparePhoto(file);
        if (!active.current) return;
        downloadPhoto(photo, file.name);
        setMessage(`WebP baixado (${Math.ceil(photo.size / 1024)} KB).`);
        return;
      }
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
        throw new Error('Escolha uma foto em JPEG, PNG, WebP ou AVIF.');
      }
      const convert = file.type === 'image/jpeg' || file.type === 'image/png' || file.size > MAX_CATALOG_PHOTO_BYTES;
      if (convert) setMessage('Convertendo para WebP…');
      const photo = convert ? await preparePhoto(file) : file;
      if (!active.current) return;
      if (!convert) {
        const bitmap = await createImageBitmap(photo).catch(() => { throw new Error('Não consegui abrir essa foto.'); });
        bitmap.close();
      }
      if (!active.current) return;
      setMessage('Enviando foto…');
      const url = await uploadCatalogPhoto(photo).catch(() => { throw new Error('Não consegui enviar a foto. Confira sua conexão e tente novamente.'); });
      if (!active.current) return;
      onSelect(url);
      setMessage(`Foto enviada em ${photo.type === 'image/webp' ? 'WebP' : 'AVIF'} (${Math.ceil(photo.size / 1024)} KB). Salve ${category ? 'a categoria' : 'o produto'} para exibi-la na loja.`);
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
          {action === 'upload' ? 'Enviando foto…' : category ? 'Enviar logo ou bandeira' : 'Enviar foto'}
          <input type="file" accept={category ? 'image/jpeg,image/png,.jpg,.jpeg,.png' : 'image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif'} disabled={!!action} className="sr-only" onChange={(event) => void handleFile(event, 'upload')} />
        </label>
        {!category && <label className="cursor-pointer rounded-lg border border-neutral-300 px-3 py-2 font-bold focus-within:ring-2 focus-within:ring-black">
          {action === 'download' ? 'Preparando…' : 'Converter e baixar em WebP'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={!!action} className="sr-only" onChange={(event) => void handleFile(event, 'download')} />
        </label>}
      </div>
      <p>JPEG e PNG são convertidos em WebP antes do envio. {!category && 'Aceita também WebP e AVIF. '}Até 20 MB por arquivo e 256 KB por foto salva.</p>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
