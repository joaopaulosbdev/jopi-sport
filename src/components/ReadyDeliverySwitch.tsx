'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/contexts/StoreContext';
import type { Product } from '@/types';

export function useReadyDelivery(items: Product[], readyOnlyPage = false) {
  const { stock, inventoryStatus, catalogStatus } = useStore();
  const [checked, setReadyOnly] = useState(false);
  const readyOnly = readyOnlyPage || checked;
  const visible = useMemo(() => readyOnly
    ? items.filter(p => p.isReadyDelivery && p.inStock && stock[p.id] > 0)
    : items, [items, readyOnly, stock]);
  const status = catalogStatus === 'ready' && readyOnly ? inventoryStatus : catalogStatus;
  return { readyOnly, setReadyOnly, visible, status };
}

export default function ReadyDeliverySwitch({ checked, onChange }: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="group inline-flex min-h-11 cursor-pointer touch-manipulation items-center gap-3 rounded-full border border-[#47494a] bg-[#1e2021] px-4 text-sm font-bold text-white transition-colors hover:border-[#FFD900] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFD900] aria-checked:border-[#FFD900] aria-checked:text-[#FFD900]">
      <span aria-hidden className="flex h-6 w-11 items-center rounded-full bg-neutral-600 p-1 transition-colors group-aria-checked:bg-[#FFD900]">
        <span className="size-4 rounded-full bg-white shadow-sm motion-safe:transition-transform group-aria-checked:translate-x-5 group-aria-checked:bg-[#121415]" />
      </span>
      Só pronta entrega
    </button>
  );
}
