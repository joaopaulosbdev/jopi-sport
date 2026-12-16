import LegalPage from '@/components/LegalPage';

export const metadata = { title: 'Termos de Serviço | Jopi Sport Shop', description: 'Condições de compra, entrega, cancelamento e devolução na Jopi Sport Shop.' };

export default function Terms() {
  return <LegalPage title="Termos de Serviço" sections={[
    ['Como comprar', 'Você pode navegar e consultar o frete sem entrar na conta. Para comprar, entre com o Google e confira seu nome, telefone e endereço. Antes de pagar, revise tamanho, versão, quantidade e eventual personalização. Você pode voltar às etapas anteriores para corrigir os dados.',
      'Faça pedidos separados para pronta entrega e encomenda. Cada modalidade tem prazos e condições de envio próprios.'],
    ['Preço e pagamento', 'A sacola mostra os valores em reais, incluindo adicionais, descontos, frete e eventuais taxas. No Pix, o desconto de 5% incide sobre os produtos. Se houver cupom válido, ele é aplicado em seguida sobre o valor já reduzido. No cartão, o cupom incide sobre o preço dos produtos sem o desconto do Pix.',
      'A InfinitePay processa o pagamento. No crédito, você pode parcelar em até 12 vezes, com até 3 vezes sem juros. De 4 a 12 vezes, confira o acréscimo e o total antes de confirmar.',
      'O prazo para pagar é de uma hora após criar o pedido. Sem confirmação, o pedido é cancelado e o estoque reservado é liberado. Se você já pagou e o pedido aparecer cancelado, fale conosco antes de pagar novamente.'],
    ['Pronta entrega', 'A entrega local é gratuita para CEPs de Maceió, AL. Para outras cidades, consulte na sacola os serviços, preços e prazos disponíveis para seu CEP. A partir de três camisas, o frete é grátis e a loja seleciona a modalidade de menor custo.'],
    ['Sob encomenda', 'As camisas são importadas da China, com frete grátis para todo o Brasil. A previsão é de 30 a 60 dias corridos a partir da confirmação do pagamento. A entrega pode ocorrer antes.',
      'A loja cobra uma taxa de importação de R$ 49,90 por pedido com uma ou duas camisas. Com três ou mais, essa taxa não é cobrada.'],
    ['Acompanhamento e atrasos', 'Em Minha conta, abra Meus pedidos para acompanhar o andamento e consultar o rastreamento quando disponível. Em caso de atraso ou descumprimento da oferta, fale conosco. Você pode exigir o cumprimento da oferta, aceitar um produto equivalente ou cancelar com restituição dos valores, conforme o Código de Defesa do Consumidor.'],
    ['Arrependimento e devolução', 'Nas compras online, você pode desistir sem apresentar motivo em até sete dias corridos a partir do recebimento. Solicite pelo WhatsApp ou e-mail abaixo. Confirmaremos o recebimento da solicitação e orientaremos a devolução sem custo.',
      'Na desistência integral, devolveremos todos os valores pagos, inclusive frete e taxas. Solicitaremos imediatamente o estorno ao meio de pagamento. O lançamento na fatura depende do emissor do cartão.'],
    ['Trocas, defeitos e erros no envio', 'Se a peça tiver defeito, chegar danificada ou for diferente da que você pediu, entre em contato com o número do pedido e uma descrição do problema. Esses casos têm garantia legal e não se limitam aos sete dias de arrependimento. Para troca por tamanho ou preferência, consulte a disponibilidade pelo atendimento.'],
    ['Condições aplicáveis', 'Valem as condições apresentadas na data da compra. Alterações futuras não reduzem os direitos de pedidos anteriores. Estes termos seguem a legislação brasileira e preservam os direitos do consumidor.'],
  ]} />;
}
