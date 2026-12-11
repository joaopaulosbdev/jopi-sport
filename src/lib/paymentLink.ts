import { getCustomerAuth } from './customerAuth';

export async function paymentLink(order: string): Promise<string> {
  const user = getCustomerAuth()?.currentUser;
  if (!user) throw new Error('Entre na sua conta para pagar.');
  const response = await fetch('https://163.176.5.170/pagamento/checkout', {
    method: 'POST',
    headers: {'Content-Type':'application/json', Authorization:'Bearer '+await user.getIdToken()},
    body: JSON.stringify({order_nsu:order})
  });
  if (!response.ok) throw new Error('Pagamento indisponível. Consulte o pedido em Minha conta.');
  return (await response.json()).url;
}
