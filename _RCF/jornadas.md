# Planejador · comparação a partir de uma ou mais jornadas

FT-039 → FT-040 e FT-041 · [pedido](../.ia.rules/state/requests/FT-039/request.md) e [marca confirmada](../.ia.rules/state/requests/FT-039/adendo-01.md). Exclusivo do estudo local. Complementa [premissas](premissas.md), [cenários](cenarios.md) e [interface](evolucao.md). O horário de um cenário, sozinho, continua sem criar produção.

O assistente DEVE orientar em três passos, distinguir volume de evidência de familiaridade com gestão, aceitar ajuste da orientação e pedir só dados faltantes para a saída escolhida. [PENDENTE-CODIGO]

A comparação DEVE distinguir dados diretos, média ponderada de jornadas equivalentes e extrapolação opcional por hora conectada, com premissas e limitações visíveis antes da confirmação. [PENDENTE-CODIGO]

O estudo DEVE manter cada destino independente, identificar projeções no orçamento, exigir ação específica para substituir dados existentes e preservar perfis, parâmetros e vínculos alheios, inclusive ao cancelar. [PENDENTE-CODIGO]

A revisão do Planejador DEVE confrontar cada superfície com o contrato aplicável, documentar evidências e lacunas e preservar funções, termos claros, ações identificáveis, foco, acesso a ajuda, responsividade e leitura do relatório. [PENDENTE-CODIGO]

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

Verificar falta de informação, cancelamento, conflito, troca de contexto, horários personalizados, projeções parciais, histórico com pesos diferentes, relatório e reabertura. Registrar a avaliação individual dos dez critérios no [estudo](../docs/ux/README.md). Inspeção técnica e roteiro guiado não comprovam usabilidade por participantes reais nem conversão comercial.
