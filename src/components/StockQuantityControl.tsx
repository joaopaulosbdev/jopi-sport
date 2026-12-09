'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export default function StockQuantityControl({
  quantity,
  onChange,
}: {
  quantity: number;
  onChange: (expected: number, next: number) => Promise<void>;
}) {
  const [value, setValue] = useState(String(quantity));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(next: number) {
    if (!Number.isSafeInteger(next) || next < 0) {
      setValue(String(quantity));
      setError('Use um número inteiro igual ou maior que zero.');
      return;
    }
    if (next === quantity) {
      setValue(String(quantity));
      setError('');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onChange(quantity, next);
    } catch (cause) {
      setValue(String(quantity));
      setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar o estoque.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-[142px]">
      <div className="inline-flex h-9 items-stretch overflow-hidden rounded-md border border-neutral-300 bg-white shadow-sm">
        <button type="button" aria-label="Diminuir estoque" disabled={saving || quantity === 0}
          onClick={() => void save(quantity - 1)}
          className="border-r border-neutral-300 px-2 text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40">
          <Minus size={14} />
        </button>
        <input aria-label="Quantidade em estoque" inputMode="numeric" pattern="[0-9]*" value={value}
          disabled={saving}
          onChange={(event) => { setValue(event.target.value.replace(/[^0-9]/g, '')); setError(''); }}
          onBlur={() => { if (!saving) void save(value === '' ? NaN : Number(value)); }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); }
            if (event.key === 'Escape') { setValue(String(quantity)); event.currentTarget.blur(); }
          }}
          className="w-14 border-0 bg-white px-1 text-center text-sm font-bold tabular-nums text-neutral-950 outline-none focus:bg-yellow-50 disabled:bg-neutral-100" />
        <button type="button" aria-label="Aumentar estoque" disabled={saving || quantity >= Number.MAX_SAFE_INTEGER}
          onClick={() => void save(quantity + 1)}
          className="border-l border-neutral-300 px-2 text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40">
          <Plus size={14} />
        </button>
      </div>
      <span className="ml-1 text-[10px] font-medium text-neutral-700">un.</span>
      {error && <p role="alert" className="mt-1 max-w-48 text-[10px] font-medium leading-tight text-red-700">{error}</p>}
      {saving && <p role="status" className="mt-1 text-[10px] text-neutral-600">Salvando…</p>}
    </div>
  );
}
