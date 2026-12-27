# Protótipo responsivo · FT-017 → FT-018

Escopo exclusivo de `docs/ux/`, conforme o [pedido](../.ia.rules/state/requests/FT-017/request.md). Os §§2–4 e 10 e os módulos de produção continuam vigentes. A [pesquisa](https://github.com/LucroDeBordo/lucrodebordo/blob/83e47133dd8ba37e1e8debcaccace9b47e0febec/docs/ux/pesquisa.md) orienta uma eventual implementação.

1. **Isolamento.** O estudo DEVE abrir localmente sem instalação ou rede, identificar dados fictícios e manter ajustes em memória. NÃO DEVE acessar o cadastro, simular persistência, instalar dependências, alterar o motor, integrar o build ou disparar publicação. Para abrir por arquivo, admite-se JavaScript de demonstração sem módulo e seleção estática de pictogramas locais com licença. A exceção termina na documentação. [1e779c3]

2. **Orientação.** A navegação DEVE manter destinos, seleção e acesso aos ajustes ao passar de barra inferior a lateral ou superior. A tela DEVE identificar competência, perfil e jornada, distinguir projeção de medição e permitir comparar as três jornadas pelos dois objetivos do §5. O resumo DEVE ligar resultado, composição de custos e origem de edição sem exigir interpretação de cores. [1e779c3]

3. **Interação.** Ações DEVEM associar ícone, nome acessível e texto quando o sentido depender dele. Ajuda breve por foco e ponteiro DEVE admitir Escape, permanência e passagem do ponteiro ao texto. Toque DEVE abrir explicação equivalente. Painéis DEVEM admitir teclado, foco visível, fechamento e retorno à origem. O editor DEVE indicar unidade, domínio, erro e efeito antes de aplicar, preservando a última seleção válida no cancelamento. [1e779c3]

4. **Adaptação.** A interface DEVE refluir até 320 CSS px, com alvos primários de pelo menos 44 × 44 CSS px, contraste de texto comum de 4,5:1 ou maior e foco livre de barras fixas. Transições de orientação DEVEM durar de 120 a 220 ms e cessar com redução de movimento. A validação DEVE abranger celular, tablet, desktop e ampliação. [1e779c3]

5. **Papel.** A impressão DEVE usar A4 retrato, fundo claro, texto selecionável e o mesmo retrato de dados do resumo, inclusive após ajuste. Identificação, premissas, objetivos, repasse projetado, deduções, margem, resultado e ressalvas DEVEM sobreviver à impressão sem menus, rolagem ou dependência de cor. A demonstração cobre um mês fictício. A adoção DEVE ainda cumprir [interface e resultados](interface-resultados.md), itens 4–6, inclusive pendências e despesas extensas. [1e779c3]

## Edição e execução · [adendo 2](../.ia.rules/state/requests/FT-017/adendo-02.md)

6. **Rascunho.** Resumo, Jornadas, Custos e Relatório DEVEM oferecer Novo, Abrir, Salvar e Calcular. Novo DEVE distinguir amostra e cálculo independente. O estudo DEVE usar o leitor e gravador de [arquivos](../src/calculation-file.ts), preservar entradas fora do recorte, validar tamanho e versão, solicitar confirmação antes de substituir e manter o original após erro ou cancelamento. Salvar DEVE oferecer download JSON v16 sem acessar o armazenamento do produto ou alegar gravação concluída no dispositivo. [bec571b]

7. **Escopo.** O editor DEVE distinguir veículo compartilhado, custos por perfil e premissas por jornada e objetivo. DEVE permitir alterar competência, repasse e origem, distância, consumo e preço, ativar ou desativar dízimo de 10%, encargos e despesas opcionais. O campo DEVE explicar unidade, preenchimento, padrão ou ausência dele e impacto. Avançados recolhidos e filtros visuais NÃO DEVEM excluir custos. Desativação preserva o cadastro e remoção exige confirmação. [bec571b]

8. **Custos.** A demonstração DEVE permitir incluir e editar fixos, recorrentes e variáveis por unidade e quantidade mensal, com subtotal mensal. Aplicar mês de 30 dias, semana de 7, ano de 12 meses. A quinzena de 15 dias DEVE ser apresentada como duas incidências mensais. Para interoperar com v16, salvar a soma mensal e identificar no nome a origem quinzenal. NÃO DEVE criar período ou campo incompatível. [bec571b]

9. **Execução.** A aplicação DEVE distinguir prévia, alterações pendentes, execução, cancelamento, falha e resultado confirmado. A barra DEVE refletir etapas concluídas, com alternativa textual, e trocar o resultado somente após sucesso. O relatório DEVE respeitar essa fronteira e indicar dados faltantes, exclusões e contexto. A futura adoção mantém os contratos integrais do produto. [bec571b]

10. **Valor de origem.** Conforme o [adendo 3](../.ia.rules/state/requests/FT-017/adendo-03.md), a UI DEVE aceitar e reexibir valor e período praticados. Mostrar separadamente a incidência e o equivalente mensal. Só adaptar a entrada quando faltar suporte ao período, de forma automática e reversível, sem exigir que a pessoa faça a conversão. [bec571b]

11. **Atualidade.** Desde o primeiro dado alterado, a interface DEVE sinalizar em texto perceptível que o resultado está desatualizado para a edição. Ao aplicar, o aviso DEVE persistir em todos os destinos até recálculo bem-sucedido, inclusive após salvar entradas, falhar ou cancelar a execução. Descartar uma edição sem aplicá-la DEVE restaurar o estado anterior. Ver [adendo 4](../.ia.rules/state/requests/FT-017/adendo-04.md). [bec571b]
