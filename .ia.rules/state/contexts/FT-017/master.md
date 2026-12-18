# Estudo de interface · 18/12/2026

Pedido do usuário em [FT-017](../../requests/FT-017/request.md), SHA-256 `0b30b3e67352b23eb712b8ecf340210031bccf9df535e91b8fe46492ad89e730`. Sem recusas indexadas. Repositório Final (consumer), WEB-BROWSER e WEB-STATIC pelo RCF §2, sem publicação editorial. A autorização cobre documentação interativa, pesquisa, commits e pushes. Preservar src, dist, dependências, dados, workflows e produto publicado.

1. FT-017 · Base vigente bb47fbb. Preservar RCF §§1–3 e 10 e os três módulos. Acrescentar apenas uma entrada para _RCF/prototipo-responsivo.md. Avaliar fontes primárias, alternativas para React, toque, teclado e papel. Leitores são projetistas e mantenedores. Validar links, custo de leitura e separação da hipótese de adoção.
2. FT-018 · Após FT-017, criar em docs/ux (livre, alternativa docs/estudos/ux) uma demonstração local com dados fictícios. Verificar telefone, tablet, desktop, transições, ajuda, painéis, navegação, foco e paridade A4. Registrar capturas, restrições e retomada. Sem migração dos editores ou motor. Conferir diff, rastreabilidade e remoto em cada etapa.

As FTs 007, 012, 014 e 016 mantêm escopo e aceite próprios. A escolha de substituir a experiência do produto fica para avaliação humana.

## Decisão documental

A FT-017 limita o contrato à demonstração. O pedido autoriza materializá-la na FT-018. A pesquisa prioriza HTML, CSS e ícones já licenciados. React Aria fica como candidato de avaliação. Inserção modular preserva os textos anteriores e evita carregar a pesquisa ao consultar regras de produção. Destino confirmado em docs/ux. O Pages só recebe dist por despacho manual.

## Integração da FT-018

[Adendo de autorização](../../requests/FT-017/adendo-01.md) do usuário em 18/12/2026, SHA-256 `977bc6fc501069cf39613adc0c6cc0a93c68460a07d9359cf46239616ffa50ef`. Commits e pushes para origin/main sem Pages. O sandbox impediu o link físico de registro e a gravação do índice Git. Operações concluídas com revisão e autorização de destino.

Base bb47fbb → registro e28d683 → contrato f621aac → demonstração 0c283ab → sincronização bd6466d. O gerador oficial preparou e finalizou os itens 1–5 pelo recorte FT-018 (mapPath), conservando as 66 pendências e duas entradas sincronizadas anteriores. Validação integral por `npm run agent:rcf:trace -- validate`. A entrada passou de 100.193 a 100.373 bytes UTF-8 LF, uma leitura adicional de 2.539 bytes apenas para o estudo. Aproximadamente 45 e 635 tokens adicionais por estimativa de quatro bytes por token, sem tokenizer ou medição de latência e custo. Incorporar a folha na entrada ampliaria todas as consultas. Os três módulos de produção ficaram intactos.

LocalWorker em leitura para riscos A4 retornou WORKER_INCOMPLETE após repetição sem progresso. Revisão direta de print-report.ts, ScenarioExpenseOverview.tsx, OfferReport.tsx e _offer-report.scss. [Resultados, limites e ordem de migração](../../../../docs/ux/validacao.md). Nenhuma alteração em src, dist, dependências ou publicação. Próxima decisão humana sobre a [galeria](../../../../docs/ux/README.md). A FT-018 continua pendente de validação, sem autorizar integrar o protótipo.

## Revisão do repasse de leitura · 18/12/2026

Recibo original examinado uma vez. Q8S registrada pelo Supervisor, revisão 1, nota 2/10. O Worker encontrou OfferReport.tsx e print-report.ts, buscou o SCSS no diretório de componentes e repetiu leituras sem entregar os riscos. WORKER_INCOMPLETE no passo 5, após quatro ações consecutivas sem progresso. O escopo era somente leitura. O estado Git determinístico do retorno indicou main limpa e alinhada a origin/main, confirmado também na retomada em 91cbb36. Sem reinício ou nova delegação.

A importação em src/styles.scss:7 resolve src/_offer-report.scss. A [revisão direta](../../../../docs/ux/validacao.md) localiza os quatro riscos e seus testes para a futura integração. A proposta continua pendente de validação humana. A sessão não disponibilizou operação nativa de compactação N7C.

## Ampliação de 18/12/2026 · base 7f2bb83

[Segundo adendo do usuário](../../requests/FT-017/adendo-02.md), SHA-256 `bac7be24061e7d437aec6dd952dcf6bf11397d8ab6cf4132b407d675e8c902d8`. Retomar as mesmas FTs e o escopo exclusivo do estudo. Nenhuma recusa indexada. Preservar visual, navegação, amostra, A4, isolamento da publicação e os cinco critérios do contrato anterior.

1. FT-017 · Ampliar a folha por referência ao formato vigente e aos painéis. Tratar quinzenas sem mudar o contrato v16. Distinguir ocultar, desativar e remover. Destinatários e rota de leitura permanecem os mesmos.
2. FT-018 · Reutilizar validação oficial e apuração local, sem alterar src ou dist. Demonstrar novo, abrir, salvar, execução com progresso real, parâmetros, ajuda, custos fixos, por uso e recorrentes, dízimo e opcionais por escopo. Verificar ida e volta do JSON, cancelamento, rejeição, edição, impressão e responsividade. Capturar telas de orientação.

[Terceiro adendo](../../requests/FT-017/adendo-03.md) de 18/12/2026, SHA-256 `6904fe8be36d9d8fe05152b771e4245c523fba4d3f14f0ef3aab917a53c99115`. O item 8 exige valor e período na interface. Manter ambos ao reabrir. Converter automaticamente só quando o formato não tiver a periodicidade. Permanecem FT-017/018 e prototipação exclusiva.

[Quarto adendo](../../requests/FT-017/adendo-04.md) de 18/12/2026, SHA-256 `2398030630290db952842e8aa5db41b1734328599bed2bcd776f193f70ab115d`. FT-017/018, item 11. Verificar aviso imediato e persistente inclusive em navegação, download, cancelamento e erro. Trabalho anterior preservado.

## Entrega para validação dos adendos 2 a 4

Base 7f2bb83 → registro eb937bd → critérios 4390b49, d99f67b e 58064bd → interface e provas e6dd51b → rastreabilidade 57efcd7 → foco e ícone e813753. A folha do estudo passou de 2.499 bytes na base Git 7f2bb83 a 5.274 bytes UTF-8 LF. Acréscimo de 2.775 bytes, aproximadamente 694 tokens por estimativa de quatro bytes por token, sem novo módulo de leitura. Permanecem os cinco itens anteriores e as entradas fora de FT-018. Seis critérios adicionais vinculados pelo gerador oficial ao código de demonstração.

A [galeria](../../../../docs/ux/README.md) e a [verificação](../../../../docs/ux/validacao.md) incluem edição, oito períodos, reabertura v16, pendência até sucesso, cancelamento, erro, teclado, responsividade e paridade A4. A preservação de períodos adicionais pelo nome é uma convenção do protótipo. A FT-018 aguarda avaliação do usuário. Nenhuma adoção no produto, modificação de dependências ou publicação.
