# Lucro de Bordo

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/marca/oficial/simbolo-escuro.svg">
  <img src="docs/marca/oficial/simbolo-claro.svg" width="84" height="84" alt="Dobra, símbolo do Lucro de Bordo">
</picture>

O Lucro de Bordo compara receitas, custos e metas do motorista. A tela inicial mostra um exemplo fictício. Use **Novo** para informar seus dados e **Calcular** para atualizar o relatório. As frentes de implementação e os critérios de aceite estão no [resumo de andamento](handoff.md), no [TODO](TODO.ia.md) e no [RCF](RCF.md).

O [guia de ferramentas e gestão](docs/ux/ferramentas.md) explica reservas, hipóteses de tributação, consulta do salário mínimo ao Banco Central e critérios do relatório. A simulação gerencial usa um arquivo próprio. O JSON do cálculo inclui a grade de cenários e os dados v16. Arquivos anteriores continuam aceitos. A tela Sobre reúne autoria e licenças.

O [estudo de interface responsiva](docs/ux/README.md) reúne o protótipo local, os mockups e exemplos A4 com dados fictícios. O app compartilha a interface e o motor. A retomada automática por perfil e a biblioteca nomeada ficam só no estudo. Para recuperar entradas no app, use **Salvar** ou **Editar dados → Cálculos salvos**.

O repositório [LucroDeBordo/core](https://github.com/LucroDeBordo/core) contém a aplicação web e seu motor de cálculo. O pacote `@lucrodebordo/core` é privado. A [identidade oficial](docs/marca/README.md) usa a Dobra em verde-petróleo e menta.

## Domínio e transferência dos cálculos

O endereço oficial é `https://lucrodebordo.jcem.pro/`. Antes da publicação, confirme o DNS, o domínio personalizado no GitHub Pages, o certificado HTTPS e, quando o login estiver ativo, a autorização no Firebase. O endereço configurado no código não comprova que esses serviços estejam ativos.

O navegador separa os dados de cada endereço. Antes da troca, exporte cada cálculo em **Salvar → Baixar arquivo JSON** e guarde as hipóteses de **Reservas** à parte. No novo endereço, aceite o aviso e importe os arquivos. O leitor mantém os formatos anteriores e inclui os dados do veículo nos novos cálculos.

## Acesso e privacidade

A [implantação temporária](_RCF/evolucao.md#login-da-implantação-pública) funciona sem login. O aviso essencial continua obrigatório. O orçamento é calculado no navegador. Quem usa o mesmo perfil do navegador pode acessar os cálculos salvos. A consulta ao Banco Central usa cache por até 30 dias na mesma competência.

Em **Novo → Veículo → Pesquisar veículo na FIPE**, filtre a marca e o modelo, escolha ano e combustível e confirme a sugestão. Também é possível consultar pelo código FIPE ou digitar o valor. A [API pública da Parallelum](https://deividfortuna.github.io/fipe/v2/) recebe os identificadores selecionados e a referência mensal. Os textos dos filtros ficam no navegador.

Em **Custos**, confira a depreciação. A sugestão editável de 5% ao ano vale quando falta histórico. Para usar a perda observada, informe a FIPE da mesma versão de doze meses antes em **Calcular pela FIPE anterior**. A valorização não gera crédito. Com prestação integral de financiamento, mantenha a reserva desativada. Em **Reposicionamento**, inclua apenas o gasto adicional do retorno vazio por km ou por hora e desconte o que já foi coberto.

Use os nomes das etapas já visitadas para voltar a elas. Ao digitar 1234 em reais, o campo mostra 1.234,00. Também pode colar R$ 1.234,56 e usar vírgula para informar frações de centavo.

### Configurar o Firebase para o Lucro de Bordo

1. No [Console Firebase](https://console.firebase.google.com/), abra o projeto existente ou crie um no plano [Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans?hl=pt-br). Analytics é dispensável.
2. Em **Visão geral do projeto → Adicionar app → Web (</>)**, registre o app como **Lucro de Bordo**. Se já existe, selecione-o. Mantenha o GitHub Pages como hospedagem.
3. Em **Authentication → Começar → Método de login**, escolha [Google](https://firebase.google.com/docs/auth/web/google-signin?hl=pt-br), ative, escolha o e-mail de suporte e salve. Para editar, reabra o provedor.
4. Em **Authentication → Configurações → Domínios autorizados**, adicione `lucrodebordo.jcem.pro` sem protocolo nem barra. Mantenha os domínios padrão do Firebase.
5. Na engrenagem **Configurações do projeto → Geral → Seus apps**, selecione o app Web e localize **Configuração do SDK → Config**. Copie para [src/config/acesso.ts](src/config/acesso.ts) apenas `projectId`, `apiKey`, `authDomain` e `appId` desse app. Preserve o `authDomain` fornecido pelo Firebase. O campo `origem` deve ser `https://lucrodebordo.jcem.pro`. Use apenas [configuração Web pública](https://firebase.google.com/docs/projects/api-keys?hl=pt-br). Nunca grave senha, token, segredo OAuth, certificado ou chave de conta de serviço.

Para retomar o login obrigatório, confirme o projeto, o provedor e o domínio no console e reative `exigirLogin` na configuração central. Google e Firebase processarão a identificação e os dados de conexão. A sessão vale na aba ou, com **Permanecer conectado**, por até 30 dias no dispositivo pessoal. Saia ao terminar em computadores compartilhados. `node scripts/verificar-login.mjs` confere a estrutura local. Com login exigido, os fluxos de release e publicação param se a configuração estiver incompleta. Esse teste não comprova habilitação do Google. Após publicar, confira a tela sem sessão com `node scripts/conferir-site.mjs --publicado --entrada`. Em janela privada, entre com Google, aceite, recarregue e saia. Confira que o acesso volta a ser bloqueado. Os cálculos sem provedor continuam testáveis com `node scripts/conferir-site.mjs --desenvolvimento`. Os testes de navegador usam Chrome e Playwright. Durante a implantação sem login, execute `node scripts/conferir-site.mjs --publicado --parallelum` para conferir a consulta real e o cálculo.

## Desenvolvimento e publicação

A paleta está em [identidade.css](src/ui/identidade.css). Após alterar cores, ilustração ou estilos, execute `node docs/ux/gerar.mjs` para sincronizar os derivados e o estudo. O build de produção só usa a fonte do produto. Veja a [auditoria e os ensaios](docs/ux/validacao.md#ft-036--integração).

Com a versão de Node indicada em `.node-version`, execute `npm ci` e `npm run dev` para abrir o servidor de desenvolvimento. Use `npm run check`, `npm run lint` e `npm test` para verificar o projeto. O comando `npm run build` gera o site estático em `dist/`.

Com as dependências instaladas, execute `npm run dev-live` e abra `http://127.0.0.1:4000/`. O servidor recarrega a página quando os arquivos mudam. Se o terminal usar Node 22, o comando obtém a versão de `.node-version` pelo npm e a usa apenas para o servidor. A primeira obtenção exige rede. As seguintes aproveitam o cache npm do projeto. Use Ctrl+C para encerrar e liberar a porta. `npm run clean` limpa a saída gerada em `dist/`.

Para uma versão estável, ajuste o manifesto, o lockfile e `scripts/notas.json` (tag anterior e notas). Valide em `dev` com `npm run release -- 0.1.14 --dry-run` e `node scripts/pacote-site.cjs local` após `npm run app:verify`. Substitua 0.1.14 pela versão pretendida. O comando herdado sem dry-run destina-se ao pacote do construtor da governança. **Para entregar o site**, use a extensão `npm run release:site -- 0.1.14`. Ela usa o preflight, o gatilho, os hooks, a documentação, o ZIP e a finalização oficiais. O workflow publica o pacote estático e o arquivo documental da revisão, confere seus hashes e permite a convergência de dev e main. Use `--resume` com o mesmo gatilho após verificar o resultado remoto. O pacote do site não é um atualizador de governança.

Para publicar a revisão de `main`, use `npm run publish` em uma árvore limpa e sincronizada, com a CLI `gh` autenticada no repositório. O comando acompanha a execução do workflow até o resultado da verificação pública. O runner instala o Node fixado, executa os testes e empacota exclusivamente `dist/` para o GitHub Pages.

### Busca e compartilhamento

O HTML de entrada contém os metadados de busca, a URL canônica e os dados estruturados da aplicação. O [Open Graph](https://ogp.me/) oferece 1200 × 630 e, como alternativa, 1080 × 1080. O cartão amplo usa 1200 × 600. A plataforma decide qual prévia exibir. Para regenerar a arte, os vetores oficiais e o ícone após mudanças na identidade, execute `node scripts/cartoes.mjs` com Chrome, Playwright e Segoe UI e confira o resultado antes de versionar. A publicação usa as imagens estáticas já revisadas.

Autoria de [JeanCarloEM](https://www.jeancarloem.com). [Repositório do projeto](https://github.com/LucroDeBordo/core) · [Licença MPL-2.0](https://www.mozilla.org/MPL/2.0/).
