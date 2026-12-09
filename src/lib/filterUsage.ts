import { doc, getFirestore, increment, updateDoc } from 'firebase/firestore';
import { getFirebaseApp } from './firebase';

const recentClicks = new Map<string, number>();

export function recordFilter(id: string) {
  const app = getFirebaseApp();
  if (!app || Date.now() - (recentClicks.get(id) ?? 0) < 1500) return;
  recentClicks.set(id, Date.now());
  void updateDoc(doc(getFirestore(app), 'filterUsage', id), {count: increment(1)})
    .catch(() => recentClicks.delete(id));
}
