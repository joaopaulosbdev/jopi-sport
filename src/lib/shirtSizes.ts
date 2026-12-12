export const shirtSizes = ['P', 'M', 'G', 'GG', 'G1', 'G2', 'G3'];

export function displaySizes(available: string[]) {
  return [...new Set([...shirtSizes, ...available])];
}
