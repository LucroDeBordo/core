# Auditoria das frentes históricas

Em 27/12/2026 o mantenedor solicitou a auditoria e a correção das lacunas das 47 frentes ainda registradas em 8613844. Encerrar as que não dependem dele. Preservar fontes, aprovações efetivas e escopos distintos. Não reabrir issues concluídas por causa da defasagem das fichas.

1. FT-001, 008 e 010. Conferir arquivos, proveniência, abas, decisões e vínculos normativos.
2. FT-002 e 009. Conferir versões, navegadores, carga em subdiretório, falhas, integração e evidência de entrega com o consumidor.
3. FT-003 a 007. Confrontar os critérios F01–F18, U01 e A01–A05 com as suítes, os artefatos e os contratos vigentes. Distinguir simulação de realização.
4. FT-018 a 080 ainda abertas. Revisar cada aceite de estudo, integração e implantação na ordem de precedência. Distinguir aprovação visual, verificação técnica e substituição por uma entrega posterior.
5. Registrar a decisão por ID, sincronizar estado e resumo, conferir os dois repositórios. Não ativar autenticação com dados ausentes.

## Critério de encerramento

Cada decisão trata do escopo da ficha, incluindo o que foi substituído por uma especificação posterior. A solicitação de consolidação e a atribuição de avaliação de UI ao supervisor permitem registrar o resultado técnico. Não se atribui ao mantenedor uma aprovação visual nova. A única aprovação usada para o fluxo de criação é a de 0990c41 e sua documentação. A escolha da Dobra consta da FT-058. As preferências históricas de apresentação que perderam objeto não se tornam decisões para o produto atual.

- [Registro original](../.ia.rules/state/contexts/FT-001/master.md) e [fontes](../.ia.rules/state/requests/FT-001/metadata.json). O SHA-256 da [planilha](UBER_PLANO_2026_CUSTOS_ATUALIZADOS.xlsx) é `e6913432ecae19a53bbe52829c7974389458656554eec148f9baad739e7d277f`. Entre e8cd078 e 8613844, o objeto Git da planilha permaneceu ca93462 e o da análise permaneceu 59cfa2c. Prevalece o RCF sobre as células de exemplo.
- [Critérios das issues 1–3](../.ia.rules/state/contexts/ISSUES-20261213/master.md), [separação dos produtos e prévia aprovada](../.ia.rules/state/contexts/FT-081/master.md), [matriz dos 15 alvos](matriz-85f8947.json) e [leitura assistiva](validacao-assistiva.md). O módulo do CORE reconstruído após o novo teste manteve SHA-256 `b522a9082ef159fdefa6b3ef4a579c0018dfb69f5e4e848c9d0600614e2b27b4`. Nenhum cálculo foi transferido ao hospedeiro.
- [Matriz da aplicação](https://github.com/LucroDeBordo/lucrodebordo/blob/c4ca7a33e9710bfded64b81e3d46568f02484186/docs/compatibilidade.md), [roteiro do estudo](https://github.com/LucroDeBordo/lucrodebordo/blob/c4ca7a33e9710bfded64b81e3d46568f02484186/docs/ux/auditoria.mjs) e [resultados dos estudos](https://github.com/LucroDeBordo/lucrodebordo/blob/c4ca7a33e9710bfded64b81e3d46568f02484186/docs/ux/validacao.md). Os caminhos de UI em planos anteriores à separação indicam os arquivos históricos, não instruções de edição nesta raiz.

## Verificação transversal da FT-009

A reexecução de `npm run app:verify` no CORE passou em tipagem, lint, 903 testes de 123 arquivos e build. No consumidor passaram 36 testes, 34 de domínio da prévia, a auditoria da demonstração e os testes do pacote. A [suíte de domínio](../src/domain) e os [casos de integração](../src/components) estão identificados abaixo pelo nome do arquivo sem o sufixo de teste.

| RCF | Evidência e limite |
| --- | --- |
| F01–F04 | contexts, initial-scenarios, vehicle-defaults, maintenance-preview e os editores do consumidor. A grade inicial de 3 perfis, 3 jornadas e 2 metas gera 18 contextos, 6 por perfil. O assistente posterior oferece 4 jornadas. O consumo de referência do Yaris é 6,8 km/L. Alterações de custo foram conferidas no gráfico, nas parcelas e no resultado. |
| F05–F06 | Arquivo antigo e novo, erro de versão, cota, importação, competência, cobertura, exclusão e recálculo. Ver FT-003 e FT-006. Em monthly-projection, o reparo de 120 com 70 cobertos acrescenta 50 no mês e contexto escolhidos, sem duplicar a parcela. |
| F07–F09 | Metas e equilíbrio em financial-target-gap e financial-target-assessment. O déficit de 170 pode exigir 200 de repasse. Razões sem denominador válido e receita zero mantêm os estados de indisponibilidade. A tarifa ao passageiro não entra no repasse do motorista. |
| F10–F14 | offer-flow e [regressão de filtros](../src/domain/offer-flow-filters.test.ts). Seis ofertas por hora deixam 3,6 candidatas após nota e zona. Reduzir os verdes de 100% a 0% leva a 2,4, 2,4, 1,8, 0,9 e 0 viagens executáveis por hora. O simulador distingue filtro, tempo e custo. A corrida de R$ 2 por 0,4 km em dois minutos produz R$ 5/km e R$ 60/h. A nota 4,75 barra a oferta e 4,80 só permite prosseguir aos demais filtros. |
| F15–F18 | financial-result preserva o prejuízo de 30 para 1, 10 ou 100 corridas com os mesmos valores. financial-target-gap e budget-financial-rates-* separam déficit, margem, exigência por unidade e valor indisponível. O componente de demanda limita a capacidade física. A comparação de jornadas e os relatórios explicitam premissas e valores necessários. O ensaio não constitui confirmação de renda, demanda comercial ou histórico pessoal. |
| U01, A01–A03 | Matriz e ensaios da aplicação, tipagem estrita, créditos dos ícones, foco por teclado, mídia de impressão e redução de movimento. A escuta com Narrador refere-se à 0.1.15. A regressão do clique no WebKit foi corrigida na aplicação, sem mudança no formato do arquivo. |
| A04–A05 | Fluxos próprios de release e Pages. O consumidor instala apenas a saída conferida do ZIP. Subdiretório, bloqueio de pacote inválido, falha de rede, cache adulterado ou negado, reuso offline e restauração da 0.1.15 verificados. O reuso offline pressupõe os recursos locais já carregados. |

## Decisão por frente

As fichas vinculadas preservam a fonte e o plano da respectiva época. A coluna de resultado distingue o que foi validado, o que foi incorporado por uma entrega posterior e a dependência externa.

| Frente | Situação | Evidência e decisão |
| --- | --- | --- |
| [FT-001](../.ia.rules/state/fronts/FT-001.ia) | Concluída | Registro e contexto mestre. Os cinco arquivos da relação de fontes coincidem com o SHA-256 registrado, inclusive a decisão de ícones. O aceite do produto tem ficha própria na FT-009. |
| [FT-002](../.ia.rules/state/fronts/FT-002.ia) | Concluída | Node 24, tipagem, lint, ES2024 e módulos ESNext. A matriz do consumidor identifica as versões efetivamente testadas. Os relatórios iniciais de ES2023 antecedem a revisão do contrato. |
| [FT-003](../.ia.rules/state/fronts/FT-003.ia) | Concluída | Identificadores, escopo, reconhecimento e reservas. Testes contexts, vehicle-defaults, cost-recognition-*, payment-reserve-references, registered-payment-amount e reserve-payment. A revisão de pagamento por competência precede a edição de hipóteses da FT-003.51c em af87cba. |
| [FT-004](../.ia.rules/state/fronts/FT-004.ia) | Concluída | Custo, receita e sensibilidade. financial-result, financial-target-assessment, financial-target-gap e budget-financial-rates-* distinguem perda, folga, meta e insuficiência. A nova prova de filtros fixa a capacidade para evitar confundir atividade com lucro. |
| [FT-005](../.ia.rules/state/fronts/FT-005.ia) | Concluída | Simulador. offer-card, offer-rating-band, offer-screening, offer-leg-caps, offer-return-policy e offer-profit-floor, mais OfferSimulator e OfferReport na aplicação. Identificação neutra do aplicativo de destino conforme a issue 1. A recomendação é condicional e não garante demanda. |
| [FT-006](../.ia.rules/state/fronts/FT-006.ia) | Concluída | Arquivo e recálculo. calculation-file, calculation-inputs, calculation-validation, maintenance-file e planner-file-header no motor. calculation-storage na UI cobre quota, conflito, cópia e versão estranha. Reimportação do JSON conferida pelo navegador. O WebKit também preservou as jornadas em três recusas de arquivo e um cancelamento, em três larguras. |
| [FT-007](../.ia.rules/state/fronts/FT-007.ia) | Concluída | Acessibilidade e edição. Ícones, painel de metas e editores verificados na aplicação. A escuta com o Narrador e o ensaio de perda do clique no WebKit complementam a verificação de teclado. Ver a matriz da aplicação. |
| [FT-008](../.ia.rules/state/fronts/FT-008.ia) | Concluída | O arquivo de 44.779 bytes tem o hash histórico. A inspeção sem salvar confirmou Painel, Custos, Resultados, RotaPro, Parametros, Viagens, Manutencao, Teste_Corrida e Fontes. Nenhuma dependência operacional dessa planilha em src ou scripts. |
| [FT-009](../.ia.rules/state/fronts/FT-009.ia) | Concluída | Integração. Ver cobertura F01–F18, U01 e A01–A05 na seção anterior. Produtos separados, testes de falha e recuperação, publicação e conferência dos bytes. O login opcional tem escopo próprio na FT-053. |
| [FT-010](../.ia.rules/state/fronts/FT-010.ia) | Concluída | A confirmação de Fluent está em decision-icons.md. O adendo de autocálculo e as correções financeiras constam das fontes preservadas. Prevalecem a dedução configurável, o piso ES2024 e a divisão dos contratos. Verificação de rastreabilidade executada no CORE. |
| [FT-018](../.ia.rules/state/fronts/FT-018.ia) | Concluída | Estudo responsivo e A4. Edição, aviso de desatualização e impressão revistos na evolução do estudo. O assistente aprovado substituiu a navegação inicial. |
| [FT-020](../.ia.rules/state/fronts/FT-020.ia) | Concluída | Ferramentas, comparação gerencial, créditos e relatório. A troca entre layouts pertencia ao estudo e não migrou como configuração obrigatória. |
| [FT-022](../.ia.rules/state/fronts/FT-022.ia) | Concluída | Cenários por documento. A prova histórica de 36 contextos por relatório está no plano da FT-021. Reabertura e relatório atual verificados separadamente. |
| [FT-024](../.ia.rules/state/fronts/FT-024.ia) | Concluída | Mata e Íris permaneceram como propostas. A escolha da Dobra na FT-058 resolveu a identificação do produto. A galeria não determina nova troca de marca. |
| [FT-026](../.ia.rules/state/fronts/FT-026.ia) | Concluída | Conta simulada e entrada sem conta na prévia. O fluxo foi refinado pelas FTs 028–032. Credenciais reais pertencem à FT-053. |
| [FT-028](../.ia.rules/state/fronts/FT-028.ia) | Concluída | Aviso, recusa, nova entrada e atribuições na prévia. O site usa o aviso essencial enquanto o login permanece desligado. |
| [FT-030](../.ia.rules/state/fronts/FT-030.ia) | Concluída | Retomada do acesso simulado. O estudo distingue os perfis fictícios. Não se atribui a eles uma sessão autenticada real. |
| [FT-032](../.ia.rules/state/fronts/FT-032.ia) | Concluída | Permanência opcional, privacidade e saída avaliadas no estudo. A sessão Google não faz parte dessa prova. |
| [FT-034](../.ia.rules/state/fronts/FT-034.ia) | Concluída | Planejador integrado com acesso configurável. A autorização da FT-063 permite a entrega sem login. A integração ativa foi comprovada nas FTs 082 e 085. |
| [FT-035](../.ia.rules/state/fronts/FT-035.ia) | Concluída | Biblioteca nomeada, retomada e confirmação de remoção pertencem à demonstração. O armazenamento real do cálculo é tratado pela FT-006. |
| [FT-036](../.ia.rules/state/fronts/FT-036.ia) | Concluída | A implantação histórica a71e018 tem execução 50411396153. A mudança de domínio e a separação substituíram o endereço antigo. Não se reinstala o monólito. |
| [FT-038](../.ia.rules/state/fronts/FT-038.ia) | Concluída | Oito caminhos de premissas no estudo original. A FT-082 unificou entradas redundantes em sete acessos, preservando dia, semana, mês e período livre. |
| [FT-040](../.ia.rules/state/fronts/FT-040.ia) | Concluída | Assistente progressivo. Origem, extrapolação, revisão e retorno aos dados foram preservados no percurso aprovado. |
| [FT-041](../.ia.rules/state/fronts/FT-041.ia) | Concluída | Auditoria do estudo. O roteiro de 0990c41 foi recuperado no consumidor, com downloads isolados, e confrontado com o relatório da prévia. |
| [FT-043](../.ia.rules/state/fronts/FT-043.ia) | Concluída | Deduções opcionais. O estudo separa dízimo e oferta e compara a base e as jornadas. A suíte pacto.test.mjs cobre variações do custo e da jornada. |
| [FT-045](../.ia.rules/state/fronts/FT-045.ia) | Concluída | Comparação de contribuições. As medições históricas e os casos por hipótese permanecem em docs/ux/validacao.md da aplicação. A mesma base foi conferida no cálculo entregue. |
| [FT-047](../.ia.rules/state/fronts/FT-047.ia) | Concluída | Semana de trabalho. semana.test.mjs cobre as 127 seleções não vazias em 24 meses, folgas, alteração de mês e reabertura de planos legados. |
| [FT-049](../.ia.rules/state/fronts/FT-049.ia) | Concluída | Integração das jornadas, semana e contribuições. Caso de controle com 23 dias menos três folgas, quatro jornadas e oferta de 5% no navegador. |
| [FT-050](../.ia.rules/state/fronts/FT-050.ia) | Concluída | A versão 0.1.14 foi entregue e conferida em a400098. O histórico permanece disponível. A implantação separada posterior está na FT-085. |
| [FT-051](../.ia.rules/state/fronts/FT-051.ia) | Concluída | Metadados, sitemap, ícone e três imagens sociais entregues. O domínio foi atualizado pelo consumidor e os arquivos foram confrontados com o pacote. |
| [FT-053](../.ia.rules/state/fronts/FT-053.ia) | Transferida, em andamento | Projeções públicas verificadas. Faltam os quatro valores públicos da instância Firebase, habilitação do Google, domínio autorizado e prova de entrada, permanência e saída com uma conta autorizada. Não inferir valores nem habilitar o login antecipadamente. |
| [FT-056](../.ia.rules/state/fronts/FT-056.ia) | Concluída | Nome, domínio e origem migrados. O site real usa lucrodebordo.jcem.pro. A autorização posterior para acesso sem login retirou a dependência de publicação indicada no registro antigo. |
| [FT-059](../.ia.rules/state/fronts/FT-059.ia) | Concluída | Dobra escolhida na FT-058. Aplicação nos dois temas, marca no cabeçalho e na folha impressa verificadas. O estudo cromático independente não foi aplicado. |
| [FT-061](../.ia.rules/state/fronts/FT-061.ia) | Concluída | Criação guiada no protótipo. Prévia revisada em 0990c41, que recebeu aprovação expressa para o fluxo e sua documentação. |
| [FT-062](../.ia.rules/state/fronts/FT-062.ia) | Concluída | Integração do assistente. Entrada, alteração de premissas, criação, persistência do arquivo e reabertura comprovadas no consumidor. |
| [FT-064](../.ia.rules/state/fronts/FT-064.ia) | Concluída | FIPE por competência. Catálogo e código 001004-9, tabela 339, novembro de 2026 e alternativa manual. Histórico restrito do provedor não é fabricado. |
| [FT-065](../.ia.rules/state/fronts/FT-065.ia) | Concluída | Assistente publicado em f208b4f no fluxo 50843865898. O endereço e a versão independente foram reconferidos na FT-085. |
| [FT-067](../.ia.rules/state/fronts/FT-067.ia) | Concluída | Prévia de campos formatados. Separação entre máscara, edição e valor, com prova registrada no plano FT-066. |
| [FT-068](../.ia.rules/state/fronts/FT-068.ia) | Concluída | Editores nativos e decimais. Digitação, reabertura e precisão validadas em conjunto com FT-071. Não usar texto formatado como valor de cálculo. |
| [FT-070](../.ia.rules/state/fronts/FT-070.ia) | Concluída | Ajuda, revisão, etapas e indicação de custos no estudo. A avaliação é complementada pela prévia aprovada da FT-082. |
| [FT-071](../.ia.rules/state/fronts/FT-071.ia) | Concluída | Criação integrada. O plano FT-069 documenta a invalidação de etapa revisitada, manutenção do financiamento e alternativa manual à consulta. |
| [FT-073](../.ia.rules/state/fronts/FT-073.ia) | Concluída | Percurso único do estudo. Conferência de origem, revisão, escolha das jornadas e aplicação sem duplicar os dados. |
| [FT-074](../.ia.rules/state/fronts/FT-074.ia) | Concluída | As quatro jornadas do caso de controle reproduziram R$ 288,82, R$ 938,24, R$ 1.587,65 e R$ 2.237,06. São hipóteses de cálculo. |
| [FT-076](../.ia.rules/state/fronts/FT-076.ia) | Concluída | Custos no estudo. Total, acesso aos editores e discriminação das parcelas avaliados no roteiro da prévia e no plano FT-075. |
| [FT-077](../.ia.rules/state/fronts/FT-077.ia) | Concluída | Custos instalados. Soma das parcelas, gráfico e total de R$ 3.861,76 coincidiram. A edição abriu o seguro de R$ 265,00 e a depreciação suspensa não foi cobrada novamente. |
| [FT-079](../.ia.rules/state/fronts/FT-079.ia) | Concluída | Sugestões no estudo. Inclusão, cobertura e nomes de serviços verificados na prévia e na evolução aprovada em 0990c41. |
| [FT-080](../.ia.rules/state/fronts/FT-080.ia) | Concluída | Catálogo aplicado aos editores. Serviços discriminados, cobertura sem duplicar custo, compatibilidade de arquivos e relatório comprovados pelos ensaios de criação e intercâmbio. |

## Reconciliação

No [registro de 8613844](https://github.com/LucroDeBordo/core/blob/8613844af8e414bb3c45939c95e6cecf5097a3c1/.ia.rules/continue.ia) havia 8 frentes em andamento e 39 em validação. O arquivo canônico original normalizado em LF tem SHA-256 `746dc43e74f17268caf45257aaa0aaa632e3516f5bc727f350248e1e267d3e30`. As 47 fichas têm fonte, plano ou detalhe localizados. Concluídas 46. A [recepção da FT-053 na aplicação](https://github.com/LucroDeBordo/lucrodebordo/commit/fd2a68eb9259e4d356ec8bcb0c5d0b67fe6e726d) precedeu a retirada da fila do CORE. [Instruções para o mantenedor](https://github.com/LucroDeBordo/lucrodebordo/blob/c4ca7a33e9710bfded64b81e3d46568f02484186/docs/acesso-google.md). O CORE não administra a autenticação.
