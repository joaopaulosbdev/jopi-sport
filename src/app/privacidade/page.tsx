import LegalPage from '@/components/LegalPage';

export const metadata = { title: 'Política de Privacidade | Jopi Sport Shop', description: 'Como a Jopi Sport Shop trata dados pessoais, protege seu CPF e atende suas solicitações.' };

export default function Privacy() {
  return <LegalPage title="Política de Privacidade" sections={[
    ['Quem cuida dos seus dados', 'A Jopi Sport Shop determina como os dados são usados na loja para manter sua conta, processar compras, entregar produtos e prestar atendimento. Você pode falar conosco pelos canais no fim desta página.'],
    ['Conta e pedidos', 'Ao entrar com o Google, usamos o identificador da conta, nome e e-mail verificado. A loja não recebe sua senha do Google. Também usamos telefone, dados dos destinatários, endereços, itens, personalizações, descontos, valores, situação do pagamento e rastreamento.',
      'Se você indicar outra pessoa para receber o pedido, informe apenas os dados necessários e compartilhe esta política com ela.'],
    ['Quando usamos o CPF', 'Salvar o CPF no perfil ou nos endereços é opcional. Você pode informá-lo só na sacola para identificar o destinatário e viabilizar a postagem. Entregas locais em Maceió dispensam CPF.',
      'No pedido, o CPF fica separado dos demais dados. O painel permite que administradores autorizados consultem o número individualmente para envio de pedidos pagos e não cancelados. O número volta a ficar oculto em até 30 segundos.',
      'Para remover um CPF salvo, abra Minha conta, edite o cadastro ou o endereço correspondente, escolha alterar ou remover, deixe o campo em branco e salve. Cada registro é independente. Isso não apaga dados de pedidos anteriores.'],
    ['Finalidades e bases legais', 'Usamos dados para atender pedidos de cotação, executar o contrato de compra, entregar produtos e prestar suporte. Também podemos tratar informações para cumprir obrigações legais ou fiscais, exercer direitos e, quando cabível, proteger a loja contra fraudes com base no legítimo interesse, respeitando seus direitos. Quando o consentimento for necessário, você poderá retirá-lo.'],
    ['Serviços que participam da compra', 'Usamos Google e Firebase para autenticação, hospedagem e armazenamento. A Oracle Cloud hospeda serviços de frete e pagamento. O ViaCEP consulta o endereço pelo CEP. A SuperFrete e as transportadoras podem receber os dados necessários para cotação, postagem e entrega, inclusive CPF quando exigido para envio.',
      'Os dados do cartão são informados na InfinitePay. A loja registra a referência, o valor e o resultado do pagamento. Não armazenamos o número completo do cartão nem o código de segurança.',
      'Se você falar conosco pelo WhatsApp ou Instagram, essas plataformas também tratarão as mensagens conforme suas políticas. Prestadores de infraestrutura podem processar dados fora do Brasil, observadas as garantias previstas na LGPD.'],
    ['Armazenamento no navegador', 'Usamos armazenamento local e de sessão para manter a sacola, o login e a continuidade da compra. Os serviços podem registrar IP e dados técnicos para segurança e funcionamento. Em aparelho compartilhado, saia da conta ao terminar. Limpar os dados do navegador pode remover a sacola e encerrar a sessão.'],
    ['Conservação e proteção', 'Conservamos os dados enquanto necessários para a conta, o envio, o atendimento e a proteção de direitos. Alguns registros podem permanecer pelo prazo exigido por lei mesmo após pedido de exclusão. Encerrada a finalidade e sem motivo legal para conservação, os dados devem ser eliminados ou anonimizados. Usamos conexões protegidas e controles de acesso.'],
    ['Seus direitos', 'Você pode solicitar confirmação do tratamento, acesso, correção, informações sobre compartilhamento, portabilidade, anonimização, bloqueio ou exclusão quando aplicáveis. Também pode se opor ao tratamento irregular, revogar consentimento e procurar a Autoridade Nacional de Proteção de Dados (ANPD). Para proteger sua conta, podemos confirmar sua identidade antes de atender à solicitação.'],
  ]} />;
}
