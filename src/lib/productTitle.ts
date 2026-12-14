import type { Product } from '@/types';

export type GenderFilterValue = 'all' | NonNullable<Product['gender']>;
export const genderNames = { Masculino: 'Masculino', Feminino: 'Feminina' } as const;

export function productTitle({ name, gender }: Pick<Product, 'name' | 'gender'>) {
  if (gender !== 'Feminino') return name;
  if (/\bfeminin[ao]\b/i.test(name)) return name.replace(/\bfeminino\b/i, 'Feminina');
  return name + ' · Feminina';
}
