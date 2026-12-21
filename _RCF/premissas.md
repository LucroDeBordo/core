# Premissas a partir do que o motorista conhece

FT-037 · extensão dos §§4, 7 e 8 · FT-038 limitada ao estudo em docs/ux. Sem alteração do arquivo, do produto publicado ou das suas referências.

O assistente DEVE agrupar por experiência e fonte, permitir combinar uma medida de distância e uma de repasse na mesma base e pedir apenas os operandos necessários, sem preencher lacunas com amostras, metas ou padrões. [5802f32]

A prévia DEVE calcular cada saída identificável independentemente, explicar o que falta e distinguir totais, taxas, hipótese, observação e extrapolação, sem divisão por zero nem arredondamento intermediário de apresentação. [5802f32]

A transferência DEVE exigir revisão explícita de ambos os totais mensais e da origem, preservar o contexto e a edição em caso de cancelamento, manter os demais parâmetros independentes e sinalizar a necessidade de recálculo. [5802f32]

## Mínimos suficientes

Considere K como todos os km de trabalho, inclusive coleta, retorno, deslocamentos vazios e espera com deslocamento. B é o repasse creditado depois das retenções da plataforma e antes das despesas do motorista. Tarifa do passageiro, faturamento bruto e lucro são grandezas diferentes. Separe uso pessoal, custos, demais receitas e ajustes. Uma fonte por total. Use a mesma janela de medição, veículo, operação e intensidade de jornada.

| O que se conhece | Menor conjunto para K e B | Limite |
|---|---|---|
| Mês completo | K e B | Dois totais independentes, sem escala |
| Dia típico | K e B do dia + dias de trabalho previstos no mês | Multiplicar ambos pelos dias previstos |
| Semana ou outro período | K e B acumulados + dias trabalhados na amostra + dias previstos | Multiplicar pela razão previstos / observados, não por quatro semanas fixas |
| Amostra de corridas | K e B do lote + número de corridas observadas + volume mensal previsto | Multiplicar os totais pela razão previstas / observadas, sem presumir a duração de um dia. Se os dois valores já são médias por corrida, usar diretamente o volume previsto com as médias |
| Médias por viagem | km totais médios por corrida, repasse médio por corrida e volume previsto | Volume mensal ou média diária × dias previstos. Incluir deslocamentos entre corridas nas médias |
| Horas conectadas | km/h, repasse/h e horas incluindo esperas | Horas da base, sem confundir velocidade em movimento com produtividade |
| Extrato e odômetro | Leituras final e inicial + repasse | K = final − inicial, descontar previamente trechos pessoais |
| Consumo medido | Litros consumidos e km/L + B | Em dinheiro substituir litros por gasto efetivamente consumido ÷ preço médio ponderado por litro |
| Sem histórico | Nenhuma estimativa automática | Roteiro de medição ou hipótese explícita, sempre identificada |

Em todas as linhas é possível obter B por K × repasse/km ou por volume × repasse unitário. Em fontes combinadas, pedir a quantidade compartilhada uma vez. A escala temporal aplica-se aos totais, nunca novamente às taxas. Observações de vários dias usam razão das somas. O usuário responde pela representatividade, especialmente em amostras pequenas. Compra de combustível sem ajuste do estoque, autonomia nominal, mistura sem eficiência medida ou mera contagem de viagens não determinam K e B.

## Fronteira com o cálculo

- Mostrar K e B da base mesmo antes de conhecer o mês. Com K positivo obter B/K. Com N corridas ou H horas informadas, obter K/N, B/N, K/H e B/H quando definidos. Exibir ausências como pendências. Um zero informado é diferente de ausência. Exigir escala e divisores positivos, quantidades observadas inteiras, médias fracionárias permitidas e dias de trabalho possíveis na competência de destino.
- A projeção transfere somente distância e repasse mensais (até seis casas decimais) com justificativa legível, base, valores e fatores. Uma mudança manual posterior exige revisar a justificativa. Viagens e horas da amostra não preenchem automaticamente o calendário, a demanda ou a avaliação de corridas. A extrapolação é condicional à jornada escolhida e não autoriza copiar resultados entre jornadas.
- Medir distância pelo consumo não lança despesa nem modifica o veículo. Verificar preço, eficiência e inclusão de combustível separadamente. A estimativa de produção não determina custos, provisões, tributação, distribuição de demanda, lucro líquido ou metas. Continuam válidas as pendências do motor e a exigência de recálculo.

## Criação guiada

[Adendo de calendário](../.ia.rules/state/requests/FT-060/adendo-01.md) · Em toda origem, inclusive mês completo sem comparação, as premissas DEVEM exibir a escala de [jornadas](jornadas.md) com segunda a sexta já marcadas na ausência de escolha. Avançar aceita o padrão sem digitação ou confirmação adicional. Preservar ajustes, alternativa mensal e edição posterior. Associar os totais mensais informados à escala escolhida sem multiplicá-los novamente.

[FT-060](../.ia.rules/state/requests/FT-060/request.md) · §§4–8. Esta revisão rege o novo cálculo no estudo e no produto. Prevalece sobre iniciar sem custos, tornar consumo facultativo e restringir a fonte operacional a etanol. Preserva a referência do §5 apenas no seu veículo e ciclo, as comparações do §6 e a leitura das versões anteriores.

1. **Premissas.** Manter todas as origens, hipóteses, revisão, jornada, metas e projeções acima e em [jornadas](jornadas.md). Só avançar com competência, origem e totais válidos. Mostrar pendências junto ao campo. Voltar preserva o rascunho. Cancelar ou falhar conserva o cálculo anterior. Só a confirmação final substitui o documento.
2. **Veículo.** Identificar tipo de propulsão, modelo, valor FIPE da competência, fonte de energia, preço por unidade e rendimento no mesmo ciclo. Cada fonte paga custa preço ÷ km por unidade, em L, kWh ou unidade compatível. Híbrido sem recarga externa usa o consumo medido de combustível. Para duas fontes pagas, exigir participação conhecida na distância e ponderar as tarifas pelas frações complementares, sem contar duas vezes o mesmo km. Não deduzir preço, eficiência ou mistura pelo nome. Reutilizar medição da primeira etapa só com compatibilidade e confirmação explícitas. A FIPE não determina base fiscal, seguro ou depreciação.
3. **Custos.** Preparar energia, pneus e manutenção para todo veículo, óleo de motor somente com combustão. Identificar cobertura de filtros, câmbio e outras intervenções aplicáveis sem duplicar reservas. Seguro, IPVA e licenciamento exigem valor ou não incidência expressa e fundamentada, nunca isenção por suposição. Aplicar os períodos e fórmulas do §8, inclusive valor por ciclo ÷ distância ou tarifa conhecida por km. Distinguir cobrança recorrente de gasto por uso. Um exemplo fictício exige escolha e revisão, nunca satisfaz por omissão uma obrigação pessoal.
4. **Integridade.** Cada obrigação aplicável exige valor finito positivo, unidade e base válidas. Impedir remoção, desativação, exclusão de grupo, abatimento indevido ou zero também após criação e na importação. A exigência incide nos parâmetros, sem criar gasto de uso com distância zero. Reavaliar ao mudar veículo, competência ou cobertura. Ausência, erro, não incidência, valor informado e inferência são distinguíveis. Impedir conclusão incompleta e suspender resultados dependentes inválidos. Não impor novos dados nem custos retroativamente ao acervo.
5. **Edição.** Reusar painéis, templates, editores e documento dos [custos](custos-e-arquivo-do-calculo.md). Permitir adicionar, alterar e remover opcionais. Manter opções avançadas recolhidas e acessíveis. Durante e depois da criação, expor origem, operandos, unidades e resultado de cada derivação. Permitir corrigir dados e escolhas, recalcular por contexto sem arredondamento intermediário e preservar as substituições explícitas. Centralizar classificação, condições, limites fundamentados e inferências em configuração legível, identificável pela FT, comum a edição, cálculo e intercâmbio versionado.
6. **Consultas.** Preservar entrada manual simultânea e prioritária. Só consultar após aviso e escolha, em segundo plano, sem dados pessoais. Para FIPE usar exclusivamente API pública gratuita adequada, por código e variante, conferir mês, fonte e valor antes de propor. Descartar respostas superadas, nunca sobrescrever edição ou bloquear por falha, indisponibilidade ou cota. Preços locais, tarifas e contratos sem referência verificável e compatível permanecem manuais.

Aceite FT-061 → FT-062 · percorrer as três etapas e retornos nos dois temas, verificar custos aplicáveis e incompatíveis, limites, inferências, falha de consulta, edição posterior, preservação no arquivo, rejeição atômica de adulteração e equivalência financeira do legado.

[Consulta Parallelum · FT-063](../.ia.rules/state/requests/FT-063/request.md) · Para a consulta voluntária do item 6, resolver a tabela mensal da [API pública v2](https://deividfortuna.github.io/fipe/v2/), usar a mesma referência para listar variantes por código e obter o preço e conferir a competência da resposta. Identificar a fonte, modelo, ano, combustível e valor antes de aplicar por escolha explícita. Sem referência compatível, preservar a entrada manual.

### [Custos adicionais na criação](../.ia.rules/state/requests/FT-069/adendo-01.md) · FT-069

- Propor a inclusão da depreciação como **reserva mensal estimada**. Para a [taxa anual](../.ia.rules/state/requests/FT-069/adendo-03.md), comparar a FIPE da competência com a do mesmo código, modelo, ano e combustível doze meses antes. Usar a perda relativa à FIPE anterior, limitada inferiormente a zero, ou sugerir 5% sem histórico comparável. Exibir hipótese, base, origem e efeito, permitir alteração de 0 a 100% e exclusão. Calcular FIPE atual × taxa anual ÷ 12, sem arredondar a razão histórica no cálculo. Preservar a separação do RCF §6. A reserva não integra simultaneamente a prestação integral, nem constitui demonstração econômica completa. Alterar o veículo ou valor invalida a referência histórica. Arquivos anteriores permanecem sem reserva automática.
- Perguntar pelo reposicionamento vazio. Oferecer o editor existente de retorno por distância ou tempo com quantidade mensal e abatimento do já coberto. Não inferir custo adicional dos km totais. Explicitar inclusão ou exclusão, validar a base selecionada e aplicar aos contextos criados. Manter edição posterior, persistência e cálculo único conforme [custos, item 3](custos-e-arquivo-do-calculo.md).
- [Pesquisa FIPE](../.ia.rules/state/requests/FT-069/adendo-04.md). Oferecer busca por marca e modelo com escolha de ano e combustível, além do código direto. Restringir o catálogo à competência e confirmar o resultado antes de aplicá-lo. O histórico depende da disponibilidade pública gratuita. Permitir informar a FIPE anterior da mesma versão para calcular a oscilação sem assinatura.

### [Redução de preenchimento](../.ia.rules/state/requests/FT-072/request.md) · FT-072

- Aplicam-se as [jornadas em lote](jornadas.md). Mostrar uma via de identificação por vez, com guias acessíveis de pesquisa por marca/modelo, código FIPE e informação manual. Confirmar a escolha em resumo único com preço, origem e edição. Trocar a via não autoriza consulta, perda de dados já confirmados ou resposta atrasada. Preencher inferências compatíveis e preservar correções.
- Na criação, antecipar as referências de IPVA e licenciamento conforme jurisdição, categoria e exercício. Para o contexto inicial do RCF, indicar hipótese SP 2026, passeio particular tributável. Distinguir valor venal oficial e previsão aproximada com a FIPE do mês. Não deduzir enquadramento nem isenção de ano-modelo ou propulsão. Permitir guia, base, correção e não incidência justificada. Desvincular estimativas incompatíveis. Indicar previamente uma faixa documentada de seguro para o uso pertinente, sem lançar uma cotação fictícia.
- Na moeda, a digitação contínua DEVE preencher centavos automaticamente da direita para a esquerda. Manter separador explícito, colagem de montantes, tarifas de maior precisão, apagamento até vazio, seleção, cursor estável e valores vindos do motor conforme [interface, item 15](evolucao.md). Quantidades, percentuais, datas e identificadores não recebem deslocamento monetário. Aplicar realce de hierarquia, ajuda contextual, redução de campos simultâneos e testes em telas estreitas, toque e teclado.

## [Origem da reserva de manutenção](../.ia.rules/state/requests/FT-078/adendo-01.md) · FT-078

Expor junto à reserva o propósito, a procedência e a conta da tarifa e do valor mensal. R$ 0,30/km na amostra fictícia é uma escolha ilustrativa para demonstrar o rateio. Não é cotação, medição do veículo nem a soma histórica de R$ 0,295/km do perfil Equilibrado. Não atribuir origem comprovada a um número por coincidência de valor. Manter a edição e as quantidades de arquivos anteriores.

Priorizar comprovantes e o custo de cada troca dividido pela distância entre trocas. Oferecer serviços identificados, sujeitos à aplicabilidade e à cobertura do contrato. Referências do §6.2 só podem preencher um serviço quando individualizadas, compatíveis e escolhidas explicitamente. Mostrar a origem e retirar o vínculo em substituições manuais.

### [Uma despesa por item](../.ia.rules/state/requests/FT-078/adendo-02.md) · FT-078

Esta regra prevalece sobre sugestões de somatórios e pacotes do §6.2. Reserva de manutenção designa a finalidade das provisões individuais. É proibido cadastrá-la como despesa genérica. A [única exceção](../.ia.rules/state/requests/FT-078/adendo-03.md) é a troca conjunta de óleo do motor e filtro de óleo. Para motores a combustão, inclusive em híbridos, ambos DEVEM constar em uma única rubrica, com preço total e intervalo comuns. Em elétricos puros essa rubrica não se aplica. Filtro de ar, filtro de cabine, pneus, alinhamento, balanceamento e cada outro serviço têm identidade, base, preço, edição e parcela próprios quando aplicáveis. Impedir repetição de rubricas obrigatórias, nomes genéricos de manutenção e combinações identificáveis. Um subtotal exige detalhamento acessível e não constitui lançamento.

[Cobertura do alinhamento](../.ia.rules/state/requests/FT-078/adendo-04.md) · Orientar a conferir a nota da troca total, parcial ou rodízio dos pneus. Se o preço já inclui alinhamento, contar o preço pago uma vez e não criar outra despesa. Só lançar alinhamento pelo valor incremental efetivamente cobrado à parte. Não presumir cobertura, decompor um preço indivisível ou adicionar tarifa automática.

Preservar arquivos anteriores, valores, quantidades e totais. Sinalizar agregados antigos para detalhamento na revisão. Não inventar divisão, reclassificar silenciosamente ou somar novamente os itens já cobertos. O usuário identifica os serviços e substitui suas bases explicitamente. Validar em criação, edição, arquivo, projeções e relatório.
