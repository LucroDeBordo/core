# Interface, acesso e continuidade

[RCF](../RCF.md) · [solicitação](../.ia.rules/state/requests/FT-033/request.md) · [decisão do DEV](../.ia.rules/state/requests/FT-033/adendo-01.md). Revisão FT-033. Prevalece sobre o adiamento do produto e a obrigatoriedade incondicional de login. A [identidade](identidade.md) rege o modo autenticado. A [demonstração](prototipo-responsivo.md) é referência de interação, sem levar perfis fictícios, falhas simuladas ou temporizações artificiais ao produto.

## Princípios permanentes e integração · FT-034

1. A interface DEVE manter uma composição comum de navegação, contexto, ação principal, conteúdo e estado. Cada destino tem título e foco próprios. Trocar de destino preserva o documento e a seleção por identidade. Uma edição admite confirmação e cancelamento sem efeitos colaterais. Telas ocultas não interceptam foco, rolagem, atalhos ou impressão. Abertura direta respeita as mesmas condições de entrada. [10f6e65]

2. Arte, papéis de cor, tipografia, ícones, contraste, temas, espaçamento, áreas de toque e movimentos DEVEM ter origem compartilhada. Distribuir conteúdo pela largura útil, empilhar sem perda, manter navegação ao alcance e trocar abas extensas por seletor compacto. Usar controles semânticos com rótulos, retorno de foco, dicas por teclado e toque, estado textual independente de cor e redução de movimento. Validar em 320 px, telefone, tablet, desktop, ampliação e A4. [10f6e65]

3. Resumo, Jornadas, Custos, Relatório, configurações e ferramentas DEVEM consumir o mesmo documento, catálogo e resultado. Aplicam-se [cenários](cenarios.md), [gestão](gestao.md) e [custos](custos-e-arquivo-do-calculo.md). Distinguir exemplo de dados pessoais, edição de resultado confirmado e reserva de despesa. Invalidar após alteração, informar causas, permitir correção e cancelamento, medir progresso pelo trabalho feito. Comparar valores exatos antes de formatar. Relatório de leitura em duas colunas na folha com paginação íntegra. [10f6e65]

4. Preservar os serviços de arquivo, salvamento explícito e conflito em uso. O adaptador de cenários DEVE ler a v16 e antecessoras suportadas, converter 3 para 4 h por identidade e preservar o documento v16 dentro do envelope versionado de grade, aceitando também o envelope do estudo. Validar tamanho total, forma, valores e todos os vínculos antes da troca. Sem renomeação, limite novo, retomada automática ou migração destrutiva do acervo no produto. Não atribuir acervo anônimo a conta. [10f6e65]

5. A configuração central versionada DEVE iniciar com login desligado, sem inicializar provedor, exigir chaves ou fingir sessão. Com login obrigatório usar exclusivamente o SDK Firebase Authentication e Google em origem isolada autorizada. Exigir configuração pública válida e identidade confirmada antes do aviso. Falha mantém bloqueio com orientação. Aplicar itens 21–29 da identidade. Não solicitar segredo nem serializar credenciais. Separar o acesso aos dados locais por conta. [10f6e65]

6. Em ambos os modos o aviso essencial DEVE anteceder cálculo, leitura do acervo e consulta externa. Aplicar vanilla-cookieconsent local e recibo afirmativo separado. Sem login, memorizar por origem, perfil do navegador e revisão, sem identificador pessoal. Reabrir na revisão nova, remoção, recusa ou invalidação. Se o armazenamento estiver bloqueado, informar e limitar o aceite explícito à página. Recusar mantém as funções bloqueadas, com opção de retornar. Sobre, privacidade e tema continuam acessíveis. Sem estatísticas. [10f6e65]

## Gestão experimental · somente FT-035

7. Somente o estudo DEVE demonstrar retomada por identidade e biblioteca local. Separar por projeto e usuário confirmado, iniciar após o aceite e descartar o estado em memória ao sair ou trocar. Guardar o último documento aplicado e válido, não digitação incompleta, com data, revisão e seleção. Restaurar como prévia que exige recálculo. Nunca substituir uma cópia inválida ou concorrente silenciosamente. Manter alternativa por arquivo. Separação lógica não protege contra acesso ao perfil do navegador ou scripts da origem. A simulação usa apenas perfis fictícios e dados de teste. [2d24a63]

8. O protótipo DEVE distinguir abrir arquivo, baixar JSON com nome escolhido, abrir da biblioteca e salvar na biblioteca. Exibir nome, data e identificação. Validar nomes e documentos, confirmar substituição e exclusão. Limitar a vinte entradas por conta, além do rascunho, para facilitar seleção e conter consumo. A cota real do navegador prevalece. Falhas não expulsam outros cálculos nem impedem download. O arquivo exportado permanece sob guarda de quem o baixou. [2d24a63]

## Fronteira de implementação

A integração conserva uma única estrutura global. Durante entrada, edição de ferramentas em tela cheia e impressão, a navegação comum fica suspensa para não competir com a tarefa. A exceção técnica do §2 para [o controlador DOM](https://github.com/LucroDeBordo/lucrodebordo/blob/83e47133dd8ba37e1e8debcaccace9b47e0febec/src/ui/planejador.js) preserva os eventos nativos e permite gerar a prévia local sem instalar um servidor. A API de montagem é tipada. Regras financeiras, schemas, sessão e ferramentas têm fonte TypeScript. O catálogo estático em src/assets alimenta HTML e TSX. O [adaptador de catálogo](https://github.com/LucroDeBordo/lucrodebordo/blob/83e47133dd8ba37e1e8debcaccace9b47e0febec/scripts/catalogo.mjs) injeta as listas da janela nos consumidores do build e do estudo, mantendo os contratos históricos do núcleo sob teste independente. O ensaio do build cobre essa integração.

## Integração estável 0.1.14

A promoção prevalece sobre restrições anteriores ao estudo nos módulos de premissas, jornadas e dízimo. Permanecem exclusivos do protótipo os itens 7 e 8 e a identidade simulada.

9. O produto DEVE compartilhar com a prévia o assistente de premissas, projeções por jornada, origem e incerteza, semana de domingo a sábado com segunda a sexta iniciais, faltas e mês efetivo. [3fd1e68]

10. O núcleo e a UI DEVEM aplicar custos vinculados à distância, dízimo opcional de 10% e oferta independente conforme os módulos específicos, mantendo coerência entre orçamento, comparação, relatório e arquivos anteriores e estendidos. [3fd1e68]

11. A entrega DEVE utilizar os ciclos extensíveis release e publish, com versão autorizada, verificação antes da distribuição, rastreio da revisão e conferência do Pages. [4b6c543]

12. A página pública DEVE oferecer título, resumo e URL canônica no HTML estático, indexação e mapa do site, dados estruturados verídicos e prévias sociais acessíveis, com imagem própria por proporção, dimensões declaradas, URLs HTTPS absolutas e sem dados das simulações. Verificar as imagens no build e após publicar. [7288b9b]

## Login da implantação pública

13. Na implantação de https://lucrodebordo.jcem.pro a configuração central DEVE exigir identificação Google via Firebase antes do aceite e de qualquer cálculo. Esta escolha substitui o padrão inicial do item 5 para produção. Preservar os demais requisitos dos itens 5 e 6, inclusive a separação de contas e a privacidade. O servidor de desenvolvimento local pode continuar livre. Parâmetros de URL ou do navegador não alteram a política do build. A distribuição com login ativo DEVE ser interrompida se faltar configuração Web pública válida. Antes da ativação, confirmar o provedor e o domínio autorizado. Falha de sessão não libera o aplicativo. [3ee3356]

14. [Exceção temporária autorizada na FT-063](../.ia.rules/state/requests/FT-063/adendo-01.md). Enquanto a ativação pública da FT-053 estiver pendente, esta distribuição DEVE usar o modo sem login do item 5, com aviso essencial e cálculo local do item 6, sem inicializar Firebase. Prevalece sobre a exigência de identificação do item 13 somente nessa implantação temporária. O retorno ao modo autenticado exige a configuração e as verificações do item 13. Erro de autenticação nunca alterna o modo. [81507b9]

15. [Edição numérica · FT-066](../.ia.rules/state/requests/FT-066/request.md). Na criação e na revisão, campos de valor DEVEM agrupar milhares com ponto durante a digitação e separar decimais com vírgula. Exibir moeda com ao menos duas casas ao preencher ou sair do campo. Quantidades seguem sua unidade. Aplicar também à colagem, inferência, consulta e reabertura. Preservar cursor, correção, ausência, zero explícito e precisão admitida, inclusive frações de centavo. A apresentação não altera o valor, o limite lógico, a validação, o cálculo ou o arquivo. Pontuação inválida não autoriza inferir outro valor. Excluir identificadores, datas e texto livre. [300a538]

16. [Ajuda](../.ia.rules/state/requests/FT-069/request.md) e [etapas](../.ia.rules/state/requests/FT-069/adendo-02.md) · FT-069. O painel lateral e o assistente DEVEM exibir dicas inteiras, sem corte pelo contêiner, ajustadas à janela e à rolagem, com acesso por ponteiro, teclado e toque. Cada guia já alcançada DEVE ser diretamente acessível, preservando o rascunho ao alternar. Impedir salto para guia inédita e conclusão com pendências. Revalidar as dependências alteradas. [300a538]
