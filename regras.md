Aqui estão as regras e funcionalidades obrigatórias que a infraestrutura do aplicativo deve contemplar antes de ir para a produção:

1. Gestão de Contas e Identidade
Deleção de Conta Completa (iOS e Android): Como você mencionou, a Apple exige um botão de exclusão de conta dentro do aplicativo. O Google Play agora também exige isso. Além da exclusão in-app, o Google obriga que você forneça um link web onde o usuário possa solicitar a exclusão dos dados sem precisar reinstalar o aplicativo. A exclusão deve apagar os dados do usuário dos servidores, não apenas desativar a conta.

Sign in with Apple (iOS): Se o aplicativo oferecer qualquer login social de terceiros (como Entrar com Google, Facebook ou X), a Apple obriga que a opção "Sign in with Apple" seja implementada e colocada em destaque.

Acesso como Visitante (Guest Mode): A Apple frequentemente rejeita aplicativos que exigem a criação de conta antes de o usuário entender o valor da plataforma. O ideal é permitir que o usuário navegue pelos serviços ou catálogo antes de ser barrado por uma tela de login.

2. Privacidade, Dados e Permissões
URL da Política de Privacidade (Ambos): É obrigatório ter uma Política de Privacidade hospedada em um link web válido. O link deve ser inserido tanto na listagem da loja quanto acessível dentro do próprio aplicativo.

Formulário de Segurança de Dados (Google Play): O Google exige o preenchimento detalhado de como o app coleta, criptografa e compartilha dados. A implementação técnica deve garantir que os dados trafeguem via HTTPS.

App Tracking Transparency - ATT (iOS): Se o aplicativo coletar dados para cruzar com outras plataformas para fins de publicidade direcionada, é obrigatório exibir o prompt nativo da Apple pedindo permissão para rastrear o usuário.

Solicitação Contextual de Permissões (Ambos): O aplicativo não pode pedir acesso à câmera, localização ou microfone logo na abertura sem motivo. A requisição de permissão deve ocorrer no momento em que a funcionalidade for usada (ex: pedir localização apenas quando o usuário for buscar um serviço próximo).

3. Moderação e Conteúdo Gerado pelo Usuário (UGC)
Como o aplicativo funcionará como um marketplace conectando prestadores de serviços e clientes, as lojas classificam isso como plataforma de Conteúdo Gerado pelo Usuário (UGC). Ambas as lojas exigem estritamente:

Um sistema para o usuário denunciar conteúdo inadequado ou prestadores/clientes abusivos.

Um sistema para bloquear usuários específicos.

Um mecanismo interno no painel administrativo para filtrar e remover conteúdos que violem os termos de uso em até 24 horas.

4. Pagamentos e Monetização
Bens Digitais vs. Serviços Físicos: Essa é uma regra de ouro que define a arquitetura de pagamentos. Se o app vender serviços que ocorrem no mundo real (como encanador, eletricista, limpeza), você deve usar gateways de pagamento externos (Stripe, Mercado Pago, Pagar.me) e não pagará as taxas das lojas. Se vender bens digitais (como uma assinatura premium dentro do app para destacar um perfil), você obrigatoriamente tem que usar o sistema de compras nativo da Apple (In-App Purchase) e do Google (Google Play Billing), sujeitando-se às taxas deles (15% a 30%).

5. Estabilidade e Experiência do Usuário (UI/UX)
Tratamento de Erros e Offline: O aplicativo não pode simplesmente fechar (crash) se o usuário estiver sem internet. Ele deve exibir uma tela amigável informando a falta de conexão.

Sem Menções a "Beta" ou "Teste": Para a aprovação em produção, nenhuma tela, metadado ou imagem nas lojas pode conter as palavras "Beta", "Versão de Teste" ou ter botões que levam a "Em breve".

Design Nativo Mínimo: A Apple rejeita aplicativos que parecem ser apenas um site empacotado (web wrapper). O app precisa ter elementos de navegação nativa e entregar uma experiência otimizada para mobil