import { Bytes, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { getFirebaseApp } from '@/lib/firebase';

export const MAX_CATALOG_PHOTO_BYTES = 256 * 1024;

export function catalogPhotoId(source?: string) {
  return source?.match(/^catalog-photo:([a-f0-9]{64})$/)?.[1];
}

function photoDocument(id: string) {
  const app = getFirebaseApp();
  if (!app) throw new Error('Firebase indisponível.');
  return doc(getFirestore(app), 'catalogPhotos', id);
}

const photos = new Map<string, Promise<string>>();

export function loadCatalogPhoto(id: string) {
  const cached = photos.get(id);
  if (cached) return cached;
  const pending = getDoc(photoDocument(id)).then((snapshot) => {
    const data = snapshot.data();
    if (!(data?.content instanceof Bytes) || !['image/webp', 'image/avif'].includes(data.type)) {
      throw new Error('Foto indisponível.');
    }
    return `data:${data.type};base64,${data.content.toBase64()}`;
  }).catch((error) => {
    photos.delete(id);
    throw error;
  });
  photos.set(id, pending);
  return pending;
}

export async function uploadCatalogPhoto(photo: Blob) {
  if (!photo.size || photo.size > MAX_CATALOG_PHOTO_BYTES) throw new Error('Tamanho de foto inválido.');
  const content = await photo.arrayBuffer();
  const header = new TextDecoder('ascii').decode(content.slice(0, 12));
  const webp = photo.type === 'image/webp' && header.startsWith('RIFF') && header.endsWith('WEBP');
  const avif = photo.type === 'image/avif' && ['ftypavif', 'ftypavis'].includes(header.slice(4));
  if (!webp && !avif) throw new Error('Formato de foto inválido.');
  const digest = await crypto.subtle.digest('SHA-256', content);
  const id = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const bytes = Bytes.fromUint8Array(new Uint8Array(content));
  await setDoc(photoDocument(id), { content: bytes, type: photo.type });
  photos.set(id, Promise.resolve(`data:${photo.type};base64,${bytes.toBase64()}`));
  return `catalog-photo:${id}`;
}
