# Premissas a partir do que o motorista conhece

FT-037 · extensão dos §§4, 7 e 8 · FT-038 limitada ao estudo em docs/ux. Sem alteração do arquivo, do produto publicado ou das suas referências.

O assistente DEVE agrupar por experiência e fonte, permitir combinar uma medida de distância e uma de repasse na mesma base e pedir apenas os operandos necessários, sem preencher lacunas com amostras, metas ou padrões. [PENDENTE-CODIGO]

A prévia DEVE calcular cada saída identificável independentemente, explicar o que falta e distinguir totais, taxas, hipótese, observação e extrapolação, sem divisão por zero nem arredondamento intermediário de apresentação. [PENDENTE-CODIGO]

A transferência DEVE exigir revisão explícita de ambos os totais mensais e da origem, preservar o contexto e a edição em caso de cancelamento, manter os demais parâmetros independentes e sinalizar a necessidade de recálculo. [PENDENTE-CODIGO]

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
