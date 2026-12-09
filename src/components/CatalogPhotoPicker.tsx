'use client';

import { useEffect, useState } from 'react';

const folder = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/fotos-catalogo`;

async function preparePhoto(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('Escolha uma imagem de até 20 MB.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Não consegui abrir essa foto. Use JPG, PNG ou WebP.');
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

  const webp = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
  if (webp?.type !== 'image/webp') throw new Error('O navegador não conseguiu converter a foto para WebP.');

  const slug = file.name.replace(/\.[^.]+$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'foto';
  const digest = await crypto.subtle.digest('SHA-256', await webp.arrayBuffer());
  const hash = Array.from(new Uint8Array(digest).slice(0, 8), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const name = `${slug}-${hash}.webp`;

  const url = URL.createObjectURL(webp);
  const download = document.createElement('a');
  download.href = url;
  download.download = name;
  download.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `${name} (${Math.ceil(webp.size / 1024)} KB)`;
}

export default function CatalogPhotoPicker({ onSelect }: { onSelect: (url: string) => void }) {
  const [photos, setPhotos] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState('');
  const [preparing, setPreparing] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${folder}.json`, { signal: controller.signal, cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json() as Promise<string[]>;
      })
      .then(setPhotos)
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-2 text-xs text-neutral-700">
      <label htmlFor="published-catalog-photo" className="block font-bold">Foto hospedada na loja</label>
      <div className="flex flex-wrap gap-2">
        <select id="published-catalog-photo" value={selected} onChange={(event) => setSelected(event.target.value)}
          disabled={!photos?.length} className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white p-2 text-black">
          <option value="">{failed ? 'Não foi possível carregar as fotos' : !photos ? 'Carregando fotos…' : photos.length ? 'Escolha uma foto publicada' : 'Nenhuma foto publicada'}</option>
          {photos?.map((name) => <option key={name} value={name}>{name.replace(/(?:-[a-f0-9]{16})?\.webp$/, '').replaceAll('-', ' ')}</option>)}
        </select>
        <button type="button" disabled={!selected} onClick={() => { onSelect(`${folder}/${selected}`); setSelected(''); }}
          className="rounded-lg bg-black px-3 py-2 font-bold text-[#FFD900] disabled:opacity-40">
          Adicionar foto da loja
        </button>
      </div>
      {selected && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${folder}/${selected}`} alt="Prévia da foto escolhida" width={96} height={96} className="h-24 w-24 rounded-lg object-contain" />
      )}
      <label className="inline-block cursor-pointer rounded-lg border border-neutral-300 px-3 py-2 font-bold focus-within:ring-2 focus-within:ring-black">
        {preparing ? 'Preparando…' : 'Preparar nova foto em WebP'}
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={preparing} className="sr-only" onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (!file) return;
          setPreparing(true);
          setMessage('');
          try {
            setMessage(`Arquivo baixado: ${await preparePhoto(file)}.`);
          } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Não consegui preparar a foto.');
          } finally {
            setPreparing(false);
          }
        }} />
      </label>
      <p>O botão baixa a versão leve. Ela aparece na lista depois que o arquivo for publicado com a loja.</p>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
