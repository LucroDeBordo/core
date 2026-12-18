# Continuidade de acesso · 18/12/2026

[Pedido no chat](../../requests/FT-029/request.md) · SHA-256 884de458552bfd48f51a42af1dbc2f0416a3b48e6a69421c48356c3dd27c98a8. Sem recusa anterior.

1. FT-029 — revisar a persistência do SDK e a revisão do aviso em [_RCF/identidade.md](../../../../_RCF/identidade.md). Preservar autenticação e aceite obrigatórios. Evitar credenciais geridas pelo app ou concessão baseada apenas em uma preferência local.
2. FT-030 — representar a sessão na aba do protótipo. Verificar recarga antes e após aceite, mudança do aviso, recusa, saída, dados inválidos e armazenamento restrito. Preservar src, dependências, dados financeiros e publicação. Sem conexão a serviços de identidade.

## Resultado

Norma em 36133aa. Protótipo em b0804f6 com vínculo em 50654f4. [Roteiro e imagens](../../../../docs/ux/README.md) e [ensaios](../../../../docs/ux/validacao.md). Recargas antes e após aceite, revisão, saída, falha de limpeza, aba independente e modo em memória testados no Chrome 159. TypeScript, ESLint, geração do estudo e 911 testes em 133 arquivos passaram. Integração real e avaliação do isolamento da origem permanecem para a implementação posterior. Pendente avaliação visual.
