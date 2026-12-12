export const shirtSizes = ['P', 'M', 'G', 'GG', 'G1', 'G2', 'G3'];

export const chartNames = { torcedor: 'Torcedor', jogador: 'Jogador', feminino: 'Feminina' };
export type ChartKey = keyof typeof chartNames;
export type SizeChart = Record<string, { width: string; length: string; weight: string }>;
export type SizeCharts = Partial<Record<ChartKey, SizeChart>>;

const weights = ['55–68', '68–78', '78–88', '88–98', '98–110', '110–122', '122–134'];
export const defaultChart: SizeChart = Object.fromEntries(shirtSizes.map((size, i) => [
  size, { width: `${50 + i * 3}–${52 + i * 3}`, length: `${70 + i * 3}–${72 + i * 3}`, weight: weights[i] },
]));

export function normalizeMeasure(value: string) {
  const parts = value.trim().replaceAll('.', ',').split(/\s*[-–—]\s*/);
  if (parts.length > 2 || parts.some(part => !/^\d{1,3}(,\d)?$/.test(part))) return '';
  const [min, max = min] = parts.map(part => Number(part.replace(',', '.')));
  return min > 0 && max >= min ? parts.join('–') : '';
}

export function displaySizes(available: string[]) {
  return [...new Set([...shirtSizes, ...available])];
}
