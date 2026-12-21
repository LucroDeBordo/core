# Abrir o total de Custos · FT-075 a FT-077

Mantenedor no chat de 21/12/2026. [Fonte](../../requests/FT-075/request.md) SHA-256 a7302393c94b5d943d6601beab81c842261010d6c945466d4593976000912687. Base f2a1d12. Sem recusa. A lista administrável do perfil não discrimina todas as parcelas da projeção.

1. FT-075 · Normatizar em _RCF/custos-e-arquivo-do-calculo.md a visibilidade e reconciliação integral, distinguindo edição e exclusão. Preservar escopos, origens e contrato financeiro.
2. FT-076 · Expor as rubricas na prévia, vincular editores existentes, conferir guias, cálculos, estados, centavos e larguras. Sem replicar cadastros nem ocultar obrigações por filtro.
3. FT-077 · Aplicar no planejador e integrar à mesma projeção. Verificar arquivos, retornos, exclusão, financiamento, edição, somas, testes e distribuição. Manter sem alteração os valores calculados.

FT-075 concluída. A composição integral é independente do filtro e dos direitos de exclusão. A soma é conciliada no valor final de apresentação. Projeção financeira e persistência permanecem canônicas.

FT-076 verificada. Quatro larguras, quatro motorizações, edição direta, obrigatoriedade e centavos. Reutilizar os valores do motor na lista, no detalhamento do orçamento e do relatório. Subtrair o total de fixos na linha de uso por km.

FT-077 implementada e verificada. O motor fornece as parcelas do veículo efetivamente computadas para Custos, Orçamento e relatório analítico. A linha de uso por km considera o subtotal fixo correto, sem mudar o resultado financeiro. As guias administram opcionais. Alterações preservam os editores e o arquivo vigentes.
- localworker conferiu as origens com git grep somente leitura. O caso do veículo com financiamento somou R$ 3.861,76 em tela e gráfico sem acrescentar depreciação. Testada a reabertura, seleção e edição do seguro em três larguras, com consulta real à Parallelum e síntese de uma página A4.
- Chrome em quatro motorizações, comparando custos detalhados, ajustes, dados anteriores e valores do relatório. 33 testes do estudo e 935 do produto aprovados. Tipagem, lint, build, validação do artefato de seis recursos e agent:verify. Mantido o aviso de tamanho do pacote do Vite.
