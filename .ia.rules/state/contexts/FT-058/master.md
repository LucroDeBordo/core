# Dobra · escolha da cor e aplicação

[Decisão do mantenedor](../../requests/FT-058/request.md) em 20/12/2026. SHA-256 161996bb6a49db9e38c9a8dbc96dfc8ca07ac3c5eb88c51cac53e080db8fc99b. Base 3b0fb7e. Sem recusa aplicável. A decisão conclui a avaliação da FT-057 e autoriza aplicar a marca no produto.

1. FT-058 — atualizar _RCF/identidade.md para orientar o uso da Dobra. Preservar geometria, temas, impressão e a separação entre marca e ícones de função.
2. FT-059 — comparar o violeta com a identidade atual no navegador, conferir contraste e justificar a decisão. Sincronizar aplicativo, estudo de interface, relatório, ícone, cartões e documentação. Validar build, testes e apresentação nos temas claro e escuro. Sem alteração financeira, de infraestrutura, sessão ou publicação.

## Resultado em dev

- FT-058 — a Dobra substitui a identificação anterior. O acréscimo de um parágrafo no módulo de identidade mantém a rota e separa a nova decisão da galeria histórica. Nenhuma mudança nos contratos de cálculo ou sessão.
- FT-059 — a comparação no Chrome favoreceu a família já usada pelo aplicativo. Verde-petróleo e menta preservam a hierarquia junto aos controles e à ilustração. Contraste mínimo da fita na entrada de 4,72 no claro e 8,03 no escuro. O [guia](../../../../docs/marca/README.md) registra os pares e os critérios. A geometria dos seis SVGs e do ícone corresponde à proposta aprovada. Nenhuma inferência de segurança do software ou preferência medida dos usuários.
- Evidência — em 390 px a barra ocupava duas linhas. A regra para contêiner estreito manteve o símbolo e o nome ao lado dos controles, sem transbordamento em 320, 368, 375, 390, 414, 768 e 1366 px nos dois temas. Capturas em docs/marca/oficial. Relatório monocromático em uma página A4. Cartões regenerados em três formatos. Node 24, check, lint, 916 testes do produto, 33 testes do estudo, build, verify-dist e conferir-site em produção local e desenvolvimento. Sem publicação.
