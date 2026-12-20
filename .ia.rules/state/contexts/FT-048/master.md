# Integração e publicação do Planejador

Pedido em ../../requests/FT-048/request.md (SHA-256 204bac0e34f102b7363fbbfae36be810196464ad209ebcc038f1b1f52ef73c8d). Versão confirmada em adendo-01.md (49f7d1f6d00cbbd73be6ae9b56cf36eecd08c8e27e8b43dbe88d5a86b3c6a1d8). Base dev 9235675, main 2aa2d28, sem recusa aplicável.

1. FT-048. Delimitar no RCF a promoção do estudo, os limites e o ciclo de entrega.
2. FT-049. Integrar núcleo, arquivos e UI com o estudo. Conferir regras de semana, premissas, cenários e contribuições, regressão, build e navegador.
3. FT-050. Estender release e utilizar publish da governança. Conferir versão 0.1.14, artefatos, revisão e site público. Preservar a versão anterior se falhar o gate de qualidade.

2b. FT-048 reaberta para o adendo-02.md (24e5bb33312302c3c512eb94f19de4c1fd4563ee0f5c9936153a8e7bd1ec915a). FT-051 antes da FT-050. Validar HTML sem execução de JS, metadados de busca, cards sociais, proporções e ativos públicos.

## Execução

FT-049 integrada em 3bf70be. FT-051 em 7652917 com proteção binária em e223337. FT-050 em 956c37f com correção YAML em 8971a77. O primeiro gatilho não iniciou a compilação e não criou tag. A versão explícita foi mantida no gatilho exclusivo d7d9a80. Artefatos e site validados em docs/ux/validacao.md. A revisão pública a400098 difere da tag apenas pela retirada do gatilho. A aceitação humana das FTs de código e das issues da campanha continua independente.
