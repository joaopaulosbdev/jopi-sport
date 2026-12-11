'use client';
import { useEffect, useState } from 'react';

export const shippingPreview = process.env.NEXT_PUBLIC_SHIPPING_PREVIEW === '1';
import type { OrderShipping as Option } from './orders';
type Result = {key: string; options: Option[]; error?: string};

const endpoint = shippingPreview ? 'http://localhost:8765' : 'https://163.176.5.170';

export async function fetchShippingOptions(cep: string, quantity: number, signal?: AbortSignal): Promise<Option[]> {
  const response = await fetch(`${endpoint}/frete/${cep}/${quantity}`, {signal});
  if (response.status === 429) throw new Error('Aguarde um instante e tente novamente.');
  if (!response.ok) throw new Error('Não foi possível consultar o frete. Confira o CEP e tente novamente.');
  const data = await response.json();
  if (!Array.isArray(data.options) || !data.options.length) throw new Error('Nenhum serviço disponível para este CEP.');
  return data.options;
}

export function useShippingOptions(cep: string, quantity: number) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [choice, setChoice] = useState<{key: string; name: string} | null>(null);
  const key = [cep, quantity, attempt].join('/');
  const ready = /^[0-9]{8}$/.test(cep) && quantity > 0;
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    let active = true;
    async function calculate() {
      try {
        const options = await fetchShippingOptions(cep, quantity, controller.signal);
        if (active) setResult({key, options});
      } catch (error) {
        if (active) setResult({key, options: [], error: error instanceof TypeError ? 'Sem conexão com o servidor de frete.' : (error as Error).message});
      }
    }
    void calculate();
    return () => { active = false; controller.abort(); };
  }, [ready, key, cep, quantity]);
  const current = ready && result?.key === key ? result : null;
  const options = current?.options ?? [];
  const selected = options.find(option => choice?.key === key && option.name === choice.name) ?? options[0];
  return {options, selected, loading: ready && !current, error: current?.error,
    select: (name: string) => setChoice({key, name}), retry: () => setAttempt(value => value + 1)};
}
