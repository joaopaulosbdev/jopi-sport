export function stockLimitMessage(quantity: number) {
  if (quantity <= 0) return 'Este produto está fora de estoque no momento.';
  if (quantity === 1) return 'Temos apenas 1 unidade disponível. Ela já está na sua sacola.';
  return `Temos apenas ${quantity} unidades disponíveis. Essa quantidade já está na sua sacola.`;
}
