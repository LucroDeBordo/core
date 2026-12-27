# Lucro de Bordo · comparação a partir de uma ou mais jornadas

FT-039 → FT-040 e FT-041 · [pedido](../.ia.rules/state/requests/FT-039/request.md) e [decisão histórica de marca, substituída pela FT-055](../.ia.rules/state/requests/FT-039/adendo-01.md). Exclusivo do estudo local. Complementa [premissas](premissas.md), [cenários](cenarios.md) e [interface](evolucao.md). O horário de um cenário, sozinho, continua sem criar produção.

O assistente DEVE orientar em três passos, distinguir volume de evidência de familiaridade com gestão, aceitar ajuste da orientação e pedir só dados faltantes para a saída escolhida. [a8bf3b2]

A comparação DEVE distinguir dados diretos, média ponderada de jornadas equivalentes e extrapolação opcional por hora conectada, com premissas e limitações visíveis antes da confirmação. [a8bf3b2]

O estudo DEVE manter cada destino independente, identificar projeções no orçamento, exigir ação específica para substituir dados existentes e preservar perfis, parâmetros e vínculos alheios, inclusive ao cancelar. [a8bf3b2]

A revisão do Lucro de Bordo DEVE confrontar cada superfície com o contrato aplicável, documentar evidências e lacunas e preservar funções, termos claros, ações identificáveis, foco, acesso a ajuda, responsividade e leitura do relatório. [3ee3356]

## Escolher, medir e conferir

A fonte escolhida orienta a coleta. A pessoa informa separadamente se quer ajuda com termos de gestão. Não atribuir nível de aptidão, confiança estatística ou probabilidade de sucesso por contagem de corridas. Permitir mudar de caminho e detalhar sem exigir cadastro.

| Evidência disponível | Orientação e método |
|---|---|
| Pouquíssima, sem histórico ou incompleta | Medir no primeiro dia ou informar hipótese explícita. Mostrar só grandezas identificáveis. Combustível não revela repasse |
| Pouca, algumas corridas ou um turno | Razões do lote, volume futuro ou repetição do dia. Avisar sobre diferenças de trânsito, espera e demanda |
| Média, período ou médias registradas | Totais de uma mesma base e dias trabalhados. Para comparar por tempo, horas conectadas incluindo espera. A média por corrida isolada não identifica horas |
| Muitos registros, períodos e durações distintos | Agrupar dias comparáveis sem sobreposição por duração diária. Pedir dias, horas por dia, km e repasse totais por grupo. Somar numeradores e denominadores antes de dividir. Nunca tirar média simples das médias |

Os mínimos para um único contexto continuam em [premissas](premissas.md). A coleta de dias para escalar produção não altera dias perdidos, agenda de demanda, quantidade de custos variáveis ou regra de calendário orçamentário do §7.

## Método e limites de validade

Para cada grupo i, Hᵢ = dias trabalhados × duração diária conectada. Para uma base única usar horas da própria base e os respectivos totais B e K. Alternativamente informar horas do mês correspondentes aos totais mensais. Não confundir viagem com conexão. Sem tempo conhecido, limitar-se à projeção original. Exigir horas positivas, totais não negativos e dias de destino possíveis no mês. Usar decimal, arredondar para até seis casas na transferência, formatar dinheiro na exibição.

Para duração h e D dias previstos, usar só os grupos dessa duração se existirem. Caso contrário, somente com escolha explícita, supor produtividade constante no conjunto comparável. B′ = ΣB × h × D / ΣH e K′ = ΣK × h × D / ΣH. Ponderação por exposição, sem ajustar por metas. É uma simulação, inclusive dentro da faixa observada. A extrapolação não prova demanda, capacidade, renda ou lucro. Orientar a separar períodos, regiões, veículos ou turnos incompatíveis. Para mudar o ritmo, usar registros daquele horário ou editar o destino diretamente.

Cada seleção fica no perfil escolhido. Reaproveitar valores em outras metas apenas por ação explícita. Registrar no arquivo a justificativa, totais, base e fatores suficientes para verificar a conta. Os valores confirmados são estimativas independentes, sem sincronismo oculto. Uma nova amostra exige repetir a projeção. Conferir antes de recalcular após trocar horas, competência ou custos. Nunca multiplicar lucro, parâmetros tributários, custos fixos ou totais de despesas por uma razão de horas. Cada contexto é recalculado pelo motor com seus parâmetros. Conferir custos por uso compartilhados e exclusões antes de tomar decisões.

## Aceite

Verificar falta de informação, cancelamento, conflito, troca de contexto, horários personalizados, projeções parciais, histórico com pesos diferentes, relatório e reabertura. Registrar a avaliação individual dos dez critérios no [estudo](https://github.com/LucroDeBordo/lucrodebordo/blob/83e47133dd8ba37e1e8debcaccace9b47e0febec/docs/ux/README.md). Inspeção técnica e roteiro guiado não comprovam usabilidade por participantes reais nem conversão comercial.

## Semana de trabalho

[Pedido e ampliação](../.ia.rules/state/contexts/FT-046/master.md) · FT-046 e FT-047. Complementa os §§5 e 7 e especializa os dias de destino nas [premissas](premissas.md).

- O sistema e a UI DEVEM permitir escolher individualmente os dias, sempre exibidos de domingo a sábado, de um a sete dias distintos em qualquer combinação, na criação e na edição do plano. Mostrar seleção, total semanal, competência, dias programados, ausências, dias efetivos e horas da jornada. Oferecer teclado, toque, nomes acessíveis, feedback textual e alternativa de informar só o total mensal. Sem escolha prévia, sugerir cinco dias de trabalho, de segunda a sexta, editáveis. Uma escolha explícita ou restaurada prevalece. Desmarcar tudo indica uma seleção incompleta, sem reativação silenciosa do padrão. [eccb6ce]

- Com dias específicos, o núcleo DEVE contar no mês civil escolhido cada data correspondente uma vez, inclusive em fevereiro bissexto, subtraindo uma única vez as ausências previstas em dias programados. Sem deduzir feriados por conta própria. A escala semanal substitui o total manual e a aproximação de 30 dias para a produção. O padrão de cinco dias semanais sem datas continua sendo uma referência orçamentária. Ausências inteiras de zero até o total programado. Sem dias efetivos, bloquear extrapolação de produção e divisões, preservando os compromissos fixos. [eccb6ce]

- Cada contexto DEVE usar os dias efetivos de destino D e horas D × h, conservando os dias observados na fonte. Reprojetar repasse e km pela base diária, histórica ou horária confirmada. Para totais mensais sem escala conhecida, pedir quantos dias os originaram antes de redimensionar. Recalcular custos vinculados, contribuições, lucro, metas e indicadores dependentes. Não multiplicar fixos mensais, custos manuais ou lucro pelo fator de dias nem presumir demanda diferente pelo nome do dia. [eccb6ce]

- O sistema DEVE permitir conferir os efeitos antes de aplicar, limitar a mudança aos destinos confirmados, informar resultados desatualizados, preservar o plano ao cancelar e registrar escala, base e competência em arquivo versionado, sem inventar dias da semana nos arquivos anteriores. Mudança de competência exige nova contagem e revisão. Comparação e relatório identificam a escala utilizada. [eccb6ce]

Aceite de calendário em dezembro de 2026. Sábado e domingo somam 8 datas. Terça e quarta somam 10. De segunda a sexta são 23. Todos os dias somam 31. Com 3 ausências nos 23 dias e 6 h/d obtêm-se 120 h no mês. A R$ 240 e 120 km por dia, o resultado antes das deduções é R$ 4.800 e 2.400 km.

## [Preenchimento único](../.ia.rules/state/requests/FT-072/request.md) · FT-072

Na criação guiada, prevalece sobre a seleção individual de destinos, a autorização separada de extrapolação e a repetição por meta. Um único [Calcular](../.ia.rules/state/requests/FT-072/adendo-01.md) DEVE aplicar a mesma base a todas as jornadas e metas do perfil e entregar a grade calculada. Independência de edição explícita posterior, documentos anteriores, perfis e escopos específicos permanecem preservados. Invalidar e permitir nova tentativa sem substituir resultado válido por lote parcial. [6c0cb44]

Usar a medição da mesma duração quando existente, senão o ritmo ponderado por exposição da base comparável conforme § de projeção. Sem horas medidas, usar como hipótese visível e editável a duração principal multiplicada pelos dias da base, ou a produção mensal distribuída pelas horas previstas da principal. Expor a jornada de referência, a origem do tempo e os fatores. Não apresentar duração deduzida como observação. Preservar totais originais na jornada de referência sem divergência. Recalcular cada resultado no motor, mantendo fixos, periodicidades e montantes mensais, incidências relativas à própria base, tarifas por uso e reservas por km aplicadas à distância pertinente. Não multiplicar o lucro.

Na base de semana típica, inferir a quantidade de dias da amostra contando dias marcados distintos. Atualizar ao alterar a escala até substituição explícita. Permitir período diferente com contagem própria. Folgas extras da competência afetam somente o destino. Distinguir histórico efetivo de calendário futuro e nunca usar divisor ausente ou nulo.

### [Viabilidade e precificação](../.ia.rules/state/requests/FT-072/adendo-02.md) · FT-072

A finalidade é planejar e reavaliar o empreendimento. Escala, estimativas e medições caracterizam a capacidade de produção. A competência serve de referência para calendário, salário, incidências e rateio comparável (§§ 6–8 do RCF). Manter a referência identificável e ajustável, sem exigir histórico para começar ou tratar a projeção como fechamento de caixa.

Com um preenchimento, comparar todas as durações e metas. Na criação, inicializar também os perfis ativos com a mesma base independente e calcular a grade completa. Identificar que resultados coincidem sob hipóteses iguais. Preservar variações explícitas posteriores por perfil, sem inventar demanda, descontos ou multiplicadores de otimismo. Preservar lacunas dos arquivos preexistentes.

Por jornada e meta, mostrar km totais K, parcela fixa rateada, custo total planejado, repasse projetado e lucro líquido, pisos para equilíbrio e para meta por km total. Na inversa linear, somar ao custo operacional somente a parte fixa adicional do pacto. Dividir pela fração remanescente do repasse já ajustada pelo pacto, incluindo no numerador o lucro pretendido para o piso da meta. Dividir por K, elevando o piso ao centavo apenas na exibição. Sem K positivo, fator positivo, meta válida ou condições da inversa, sinalizar a indisponibilidade correspondente. Comparar sem arredondamento. Distinguir prejuízo, cobertura de custos e alcance da meta. Identificar repasse do motorista, premissas de volume e limitação comercial. Reavaliar diante de mudanças de produção, preço praticável e custos, sem prometer demanda nem decidir pelo motorista.
